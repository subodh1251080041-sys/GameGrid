package com.gamegrid.web;

import com.gamegrid.database.MongoConnectionManager;
import com.gamegrid.database.MongoDatabaseInitializer;
import com.gamegrid.exception.DatabaseException;
import com.gamegrid.exception.GameGridException;
import com.gamegrid.model.*;
import com.gamegrid.payment.CreditCardPaymentStrategy;
import com.gamegrid.payment.PaymentStrategy;
import com.gamegrid.payment.UpiPaymentStrategy;
import com.gamegrid.payment.WalletPaymentStrategy;
import com.gamegrid.repository.*;
import com.gamegrid.service.*;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.*;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;

/**
 * Embedded HTTP Web Server for Game Grid.
 * Serves the web storefront UI (web/) and REST JSON APIs backed by MongoDB via existing Services & Repositories.
 */
public class GameGridWebServer {
    private static final int DEFAULT_PORT = 8080;

    private final GameRepository gameRepo;
    private final UserRepository userRepo;
    private final OrderRepository orderRepo;
    private final CouponRepository couponRepo;
    private final ReviewRepository reviewRepo;

    private final AuthService authService;
    private final CatalogService catalogService;
    private final CheckoutService checkoutService;
    private final ReviewService reviewService;

    private final Map<String, String> sessions = new ConcurrentHashMap<>();
    private final Path webRoot = Paths.get("frontend", "dist").toAbsolutePath().normalize();

    public GameGridWebServer() {
        MongoDatabaseInitializer.initialize();
        this.gameRepo = new GameRepository();
        this.userRepo = new UserRepository();
        this.orderRepo = new OrderRepository();
        this.couponRepo = new CouponRepository();
        this.reviewRepo = new ReviewRepository();

        this.authService = new AuthService(userRepo);
        this.catalogService = new CatalogService(gameRepo);
        this.checkoutService = new CheckoutService(userRepo, orderRepo, couponRepo);
        this.reviewService = new ReviewService(reviewRepo, gameRepo);
    }

    public static void main(String[] args) {
        int port = DEFAULT_PORT;
        String envPort = System.getenv("PORT");
        if (envPort != null && !envPort.trim().isEmpty()) {
            try {
                port = Integer.parseInt(envPort.trim());
            } catch (NumberFormatException ignored) {}
        }

        try {
            GameGridWebServer app = new GameGridWebServer();
            app.start(port);
        } catch (DatabaseException e) {
            System.err.println("\n[DATABASE CONNECTION ERROR] " + e.getMessage());
            System.err.println("Start MongoDB Community Server on mongodb://localhost:27017 and retry.");
            System.exit(1);
        } catch (IOException e) {
            System.err.println("\n[WEB SERVER ERROR] Could not bind port " + port + ": " + e.getMessage());
            System.exit(1);
        }
    }

    public void start(int port) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/api/", this::handleApi);
        server.createContext("/", this::handleStatic);
        server.setExecutor(Executors.newFixedThreadPool(8));
        server.start();

        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            server.stop(0);
            MongoConnectionManager.close();
        }));

        System.out.println("============================================================");
        System.out.println("  GAME GRID WEB STOREFRONT RUNNING");
        System.out.println("============================================================");
        System.out.println("  Web URL  : http://localhost:" + port);
        System.out.println("  MongoDB  : " + MongoConnectionManager.getMongoUri() + " / " + MongoConnectionManager.getDatabaseName());
        System.out.println("  Demo User: gamer_john / pass123  |  Admin: admin / admin123");
        System.out.println("  Press Ctrl+C to stop the server.");
        System.out.println("============================================================");
    }

    private void handleStatic(HttpExchange exchange) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 405, Map.of("error", "Method not allowed"));
            return;
        }
        String rawPath = exchange.getRequestURI().getPath();
        if (rawPath == null || rawPath.equals("/")) {
            rawPath = "/index.html";
        }
        Path target = webRoot.resolve(rawPath.substring(1)).normalize();
        if (!target.startsWith(webRoot) || !Files.exists(target) || Files.isDirectory(target)) {
            target = webRoot.resolve("index.html");
        }
        if (!Files.exists(target)) {
            sendText(exchange, 404, "text/plain", "Web assets not found in " + webRoot);
            return;
        }

        byte[] bytes = Files.readAllBytes(target);
        String contentType = guessContentType(target.toString());
        exchange.getResponseHeaders().set("Content-Type", contentType);
        exchange.sendResponseHeaders(200, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private void handleApi(HttpExchange exchange) throws IOException {
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, X-Session-Token");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");

        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }

        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod().toUpperCase();

        try {
            if (path.equals("/api/health") && method.equals("GET")) {
                MongoConnectionManager.verifyConnection();
                sendJson(exchange, 200, Map.of(
                        "status", "UP",
                        "database", MongoConnectionManager.getDatabaseName(),
                        "uri", MongoConnectionManager.getMongoUri()
                ));
                return;
            }

            if (path.equals("/api/games") && method.equals("GET")) {
                handleGetGames(exchange);
                return;
            }

            if (path.startsWith("/api/games/") && path.endsWith("/reviews") && method.equals("GET")) {
                String gameId = path.substring("/api/games/".length(), path.length() - "/reviews".length());
                List<Map<String, Object>> list = new ArrayList<>();
                for (Review r : reviewService.getReviewsForGame(gameId)) {
                    list.add(reviewToMap(r));
                }
                sendJson(exchange, 200, Map.of("reviews", list));
                return;
            }

            if (path.equals("/api/coupons") && method.equals("GET")) {
                List<Map<String, Object>> list = new ArrayList<>();
                for (Coupon c : couponRepo.findAll()) {
                    if (c.isActive()) list.add(couponToMap(c));
                }
                sendJson(exchange, 200, Map.of("coupons", list));
                return;
            }

            if (path.equals("/api/auth/login") && method.equals("POST")) {
                Map<String, Object> body = readJsonBody(exchange);
                String username = JsonUtil.getString(body, "username", "");
                String password = JsonUtil.getString(body, "password", "");
                User user = authService.login(username, password);
                String token = UUID.randomUUID().toString();
                sessions.put(token, user.getUsername());
                sendJson(exchange, 200, Map.of(
                        "token", token,
                        "user", buildUserPayload(user)
                ));
                return;
            }

            if (path.equals("/api/auth/register") && method.equals("POST")) {
                Map<String, Object> body = readJsonBody(exchange);
                String username = JsonUtil.getString(body, "username", "");
                String email = JsonUtil.getString(body, "email", "");
                String password = JsonUtil.getString(body, "password", "");
                double deposit = JsonUtil.getDouble(body, "initialDeposit", 0.0);
                Customer customer = authService.registerCustomer(username, email, password, deposit);
                String token = UUID.randomUUID().toString();
                sessions.put(token, customer.getUsername());
                sendJson(exchange, 201, Map.of(
                        "token", token,
                        "user", buildUserPayload(customer)
                ));
                return;
            }

            if (path.equals("/api/auth/logout") && method.equals("POST")) {
                String token = exchange.getRequestHeaders().getFirst("X-Session-Token");
                if (token != null) sessions.remove(token);
                sendJson(exchange, 200, Map.of("ok", true));
                return;
            }

            // Authenticated endpoints
            User currentUser = requireAuth(exchange);
            if (currentUser == null) return;

            if (path.equals("/api/me") && method.equals("GET")) {
                sendJson(exchange, 200, Map.of("user", buildUserPayload(currentUser)));
                return;
            }

            if (path.equals("/api/wallet/deposit") && method.equals("POST")) {
                if (!(currentUser instanceof Customer c)) {
                    sendJson(exchange, 403, Map.of("error", "Only customer accounts have a wallet."));
                    return;
                }
                Map<String, Object> body = readJsonBody(exchange);
                double amount = JsonUtil.getDouble(body, "amount", 0.0);
                if (amount <= 0 || amount > 100000) {
                    sendJson(exchange, 400, Map.of("error", "Deposit amount must be between ₹1 and ₹100,000."));
                    return;
                }
                c.addFunds(amount);
                userRepo.save(c);
                sendJson(exchange, 200, Map.of("user", buildUserPayload(c)));
                return;
            }

            if (path.equals("/api/wishlist/toggle") && method.equals("POST")) {
                if (!(currentUser instanceof Customer c)) {
                    sendJson(exchange, 403, Map.of("error", "Only customer accounts have a wishlist."));
                    return;
                }
                Map<String, Object> body = readJsonBody(exchange);
                String gameId = JsonUtil.getString(body, "gameId", "").trim().toUpperCase();
                catalogService.getGameById(gameId);
                boolean added;
                if (c.getWishlistGameIds().contains(gameId)) {
                    c.removeFromWishlist(gameId);
                    added = false;
                } else {
                    c.addToWishlist(gameId);
                    added = true;
                }
                userRepo.save(c);
                sendJson(exchange, 200, Map.of("added", added, "user", buildUserPayload(c)));
                return;
            }

            if (path.equals("/api/checkout") && method.equals("POST")) {
                if (!(currentUser instanceof Customer c)) {
                    sendJson(exchange, 403, Map.of("error", "Only customer accounts can purchase games."));
                    return;
                }
                handleCheckout(exchange, c);
                return;
            }

            if (path.equals("/api/orders") && method.equals("GET")) {
                List<Order> orders = (currentUser instanceof Admin)
                        ? orderRepo.findAll()
                        : orderRepo.findByCustomerId(currentUser.getId());
                List<Map<String, Object>> list = new ArrayList<>();
                for (Order o : orders) list.add(orderToMap(o));
                sendJson(exchange, 200, Map.of("orders", list));
                return;
            }

            if (path.equals("/api/reviews") && method.equals("POST")) {
                if (!(currentUser instanceof Customer c)) {
                    sendJson(exchange, 403, Map.of("error", "Only customer accounts can post reviews."));
                    return;
                }
                Map<String, Object> body = readJsonBody(exchange);
                String gameId = JsonUtil.getString(body, "gameId", "").trim().toUpperCase();
                int rating = JsonUtil.getInt(body, "rating", 5);
                String comment = JsonUtil.getString(body, "comment", "");
                Review review = reviewService.addReview(c, gameId, rating, comment);
                sendJson(exchange, 201, Map.of("review", reviewToMap(review)));
                return;
            }

            // Admin endpoints
            if (path.startsWith("/api/admin/")) {
                if (!(currentUser instanceof Admin)) {
                    sendJson(exchange, 403, Map.of("error", "Administrator privileges required."));
                    return;
                }
                handleAdminRoutes(exchange, path, method);
                return;
            }

            sendJson(exchange, 404, Map.of("error", "Endpoint not found: " + path));
        } catch (GameGridException e) {
            sendJson(exchange, 400, Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException e) {
            sendJson(exchange, 400, Map.of("error", e.getMessage()));
        } catch (DatabaseException e) {
            sendJson(exchange, 503, Map.of("error", e.getMessage()));
        } catch (Exception e) {
            sendJson(exchange, 500, Map.of("error", "Server error: " + e.getMessage()));
        }
    }

    private void handleGetGames(HttpExchange exchange) throws IOException {
        Map<String, String> query = parseQuery(exchange.getRequestURI().getRawQuery());
        String q = query.getOrDefault("q", "").trim();
        String genreParam = query.getOrDefault("genre", "").trim();
        String sort = query.getOrDefault("sort", "").trim();
        boolean onSale = "true".equalsIgnoreCase(query.get("onSale"));
        double maxPrice = -1;
        if (query.containsKey("maxPrice") && !query.get("maxPrice").isEmpty()) {
            try {
                maxPrice = Double.parseDouble(query.get("maxPrice"));
            } catch (NumberFormatException ignored) {}
        }

        List<Game> games;
        if (onSale) {
            games = catalogService.getOnSaleGames();
        } else if ("rating".equalsIgnoreCase(sort)) {
            games = catalogService.getGamesSortedByRating();
        } else if ("price_asc".equalsIgnoreCase(sort)) {
            games = catalogService.getGamesSortedByPrice(true);
        } else if ("price_desc".equalsIgnoreCase(sort)) {
            games = catalogService.getGamesSortedByPrice(false);
        } else {
            games = catalogService.getAllGames();
        }

        if (!q.isEmpty()) {
            String ql = q.toLowerCase();
            games = games.stream()
                    .filter(g -> g.getTitle().toLowerCase().contains(ql) || g.getPublisher().toLowerCase().contains(ql))
                    .toList();
        }
        if (!genreParam.isEmpty() && !"ALL".equalsIgnoreCase(genreParam)) {
            Genre targetGenre = Genre.fromString(genreParam);
            games = games.stream().filter(g -> g.getGenre() == targetGenre).toList();
        }
        if (maxPrice >= 0) {
            double cap = maxPrice;
            games = games.stream().filter(g -> g.calculateFinalPrice() <= cap).toList();
        }

        List<Map<String, Object>> payload = new ArrayList<>();
        for (Game g : games) {
            payload.add(gameToMap(g));
        }
        sendJson(exchange, 200, Map.of("games", payload));
    }

    private void handleCheckout(HttpExchange exchange, Customer customer) throws IOException, GameGridException {
        Map<String, Object> body = readJsonBody(exchange);
        List<String> gameIds = JsonUtil.getStringList(body, "gameIds");
        if (gameIds.isEmpty()) {
            sendJson(exchange, 400, Map.of("error", "No games selected for checkout."));
            return;
        }
        String couponCode = JsonUtil.getString(body, "couponCode", "");
        String paymentMethod = JsonUtil.getString(body, "paymentMethod", "WALLET").toUpperCase();

        PaymentStrategy strategy = switch (paymentMethod) {
            case "CARD" -> new CreditCardPaymentStrategy(
                    JsonUtil.getString(body, "cardNumber", ""),
                    JsonUtil.getString(body, "cardHolder", customer.getUsername()),
                    JsonUtil.getString(body, "cardExpiry", "12/28")
            );
            case "UPI" -> new UpiPaymentStrategy(JsonUtil.getString(body, "upiId", ""));
            default -> new WalletPaymentStrategy();
        };

        Order order;
        if (gameIds.size() == 1) {
            Game g = catalogService.getGameById(gameIds.get(0));
            order = checkoutService.buySingleGame(customer, g, strategy, couponCode);
        } else {
            customer.getCart().clear();
            for (String id : gameIds) {
                Game g = catalogService.getGameById(id);
                customer.getCart().addItem(g);
            }
            order = checkoutService.checkoutCart(customer, strategy, couponCode);
        }

        // Remove purchased games from wishlist if present
        for (String id : gameIds) {
            customer.removeFromWishlist(id);
        }
        userRepo.save(customer);

        sendJson(exchange, 200, Map.of(
                "order", orderToMap(order),
                "user", buildUserPayload(customer)
        ));
    }

    private void handleAdminRoutes(HttpExchange exchange, String path, String method) throws IOException, GameGridException {
        if (path.equals("/api/admin/analytics") && method.equals("GET")) {
            List<Order> orders = orderRepo.findAll();
            double totalRevenue = orders.stream().mapToDouble(Order::getFinalTotal).sum();
            double totalDiscounts = orders.stream().mapToDouble(Order::getDiscountAmount).sum();
            int gamesSold = orders.stream().mapToInt(o -> o.getGameTitles().size()).sum();
            double aov = orders.isEmpty() ? 0.0 : totalRevenue / orders.size();

            List<Map<String, Object>> coupons = new ArrayList<>();
            for (Coupon c : couponRepo.findAll()) coupons.add(couponToMap(c));

            List<Map<String, Object>> users = new ArrayList<>();
            for (User u : userRepo.findAll()) users.add(buildUserSummary(u));

            sendJson(exchange, 200, Map.of(
                    "totalOrders", orders.size(),
                    "totalGamesSold", gamesSold,
                    "totalRevenue", totalRevenue,
                    "totalDiscounts", totalDiscounts,
                    "averageOrderValue", aov,
                    "totalGamesInCatalog", catalogService.getAllGames().size(),
                    "coupons", coupons,
                    "users", users
            ));
            return;
        }

        if (path.equals("/api/admin/games") && method.equals("POST")) {
            Map<String, Object> body = readJsonBody(exchange);
            String type = JsonUtil.getString(body, "editionType", "STANDARD");
            String id = JsonUtil.getString(body, "gameId", "").trim().toUpperCase();
            if (id.isEmpty()) {
                sendJson(exchange, 400, Map.of("error", "Game ID is required."));
                return;
            }
            if (gameRepo.existsById(id)) {
                sendJson(exchange, 400, Map.of("error", "Game ID '" + id + "' already exists."));
                return;
            }
            String title = JsonUtil.getString(body, "title", "");
            Genre genre = Genre.fromString(JsonUtil.getString(body, "genre", "ACTION"));
            String publisher = JsonUtil.getString(body, "publisher", "");
            double basePrice = JsonUtil.getDouble(body, "basePrice", 999.0);
            double discount = JsonUtil.getDouble(body, "discountPercentage", 0.0);
            double rating = JsonUtil.getDouble(body, "rating", 4.5);
            int year = JsonUtil.getInt(body, "releaseYear", 2025);
            double sizeGb = JsonUtil.getDouble(body, "sizeGb", 25.0);
            String extra1 = JsonUtil.getString(body, "extra1", "true");
            String extra2 = JsonUtil.getString(body, "extra2", "true");
            String extra3 = JsonUtil.getString(body, "extra3", "500.0");

            Game game = GameFactory.createGame(type, id, title, genre, publisher,
                    basePrice, discount, rating, year, sizeGb, extra1, extra2, extra3);
            catalogService.addGame(game);
            sendJson(exchange, 201, Map.of("game", gameToMap(game)));
            return;
        }

        if (path.startsWith("/api/admin/games/") && path.endsWith("/discount") && method.equals("PUT")) {
            String gameId = path.substring("/api/admin/games/".length(), path.length() - "/discount".length());
            Map<String, Object> body = readJsonBody(exchange);
            double discount = JsonUtil.getDouble(body, "discountPercentage", 0.0);
            catalogService.updateDiscount(gameId, discount);
            Game updated = catalogService.getGameById(gameId);
            sendJson(exchange, 200, Map.of("game", gameToMap(updated)));
            return;
        }

        if (path.startsWith("/api/admin/games/") && method.equals("DELETE")) {
            String gameId = path.substring("/api/admin/games/".length());
            boolean deleted = catalogService.removeGame(gameId);
            if (!deleted) {
                sendJson(exchange, 404, Map.of("error", "Game not found: " + gameId));
                return;
            }
            sendJson(exchange, 200, Map.of("deleted", true, "gameId", gameId.toUpperCase()));
            return;
        }

        if (path.equals("/api/admin/coupons") && method.equals("POST")) {
            Map<String, Object> body = readJsonBody(exchange);
            String code = JsonUtil.getString(body, "couponCode", "").trim().toUpperCase();
            double discount = JsonUtil.getDouble(body, "discountPercentage", 10.0);
            double minOrder = JsonUtil.getDouble(body, "minimumPurchaseAmount", 0.0);
            boolean active = JsonUtil.getBoolean(body, "active", true);
            Coupon coupon = new Coupon(code, discount, minOrder, active);
            couponRepo.save(coupon);
            sendJson(exchange, 201, Map.of("coupon", couponToMap(coupon)));
            return;
        }

        sendJson(exchange, 404, Map.of("error", "Admin endpoint not found"));
    }

    private User requireAuth(HttpExchange exchange) throws IOException {
        String token = exchange.getRequestHeaders().getFirst("X-Session-Token");
        if (token == null || !sessions.containsKey(token)) {
            sendJson(exchange, 401, Map.of("error", "Authentication required. Please sign in."));
            return null;
        }
        String username = sessions.get(token);
        Optional<User> opt = userRepo.findByUsername(username);
        if (opt.isEmpty()) {
            sessions.remove(token);
            sendJson(exchange, 401, Map.of("error", "Session expired. Please sign in again."));
            return null;
        }
        return opt.get();
    }

    private Map<String, Object> buildUserPayload(User u) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("userId", u.getId());
        map.put("username", u.getUsername());
        map.put("email", u.getEmail());
        map.put("role", u.getRole());
        if (u instanceof Customer c) {
            List<Order> orders = orderRepo.findByCustomerId(c.getId());
            double totalSpent = orders.stream().mapToDouble(Order::getFinalTotal).sum();
            double totalSavings = orders.stream().mapToDouble(Order::getDiscountAmount).sum();
            map.put("walletBalance", c.getWalletBalance());
            map.put("ownedGames", new ArrayList<>(c.getOwnedGameIds()));
            map.put("wishlist", new ArrayList<>(c.getWishlistGameIds()));
            map.put("totalSpent", Math.round(totalSpent * 100.0) / 100.0);
            map.put("totalSavings", Math.round(totalSavings * 100.0) / 100.0);
            map.put("orderCount", orders.size());
        } else if (u instanceof Admin a) {
            map.put("department", a.getDepartment());
        }
        return map;
    }

    private Map<String, Object> buildUserSummary(User u) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("userId", u.getId());
        map.put("username", u.getUsername());
        map.put("email", u.getEmail());
        map.put("role", u.getRole());
        if (u instanceof Customer c) {
            map.put("walletBalance", c.getWalletBalance());
            map.put("ownedCount", c.getOwnedGameIds().size());
        } else if (u instanceof Admin a) {
            map.put("department", a.getDepartment());
        }
        return map;
    }

    private Map<String, Object> gameToMap(Game g) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("gameId", g.getId());
        m.put("title", g.getTitle());
        m.put("genre", g.getGenre().name());
        m.put("publisher", g.getPublisher());
        m.put("basePrice", g.getBasePrice());
        m.put("discountPercentage", g.getDiscountPercentage());
        m.put("finalPrice", g.calculateFinalPrice());
        m.put("rating", g.getRating());
        m.put("releaseYear", g.getReleaseYear());
        m.put("sizeGb", g.getSizeGb());
        m.put("displayType", g.getDisplayType());
        m.put("detailsSummary", g.getDetailsSummary());
        String editionType = (g instanceof DeluxeGame) ? "DELUXE"
                : (g instanceof EarlyAccessGame) ? "EARLY_ACCESS" : "STANDARD";
        m.put("editionType", editionType);
        return m;
    }

    private Map<String, Object> orderToMap(Order o) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("orderId", o.getOrderId());
        m.put("userId", o.getCustomerId());
        m.put("customerUsername", o.getCustomerUsername());
        m.put("gameTitles", o.getGameTitles());
        List<Map<String, Object>> itemMaps = new ArrayList<>();
        for (Order.OrderItem it : o.getItems()) {
            itemMaps.add(Map.of(
                    "gameId", it.getGameId(),
                    "title", it.getTitle(),
                    "priceAtPurchase", it.getPriceAtPurchase()
            ));
        }
        m.put("items", itemMaps);
        m.put("subtotal", o.getSubtotal());
        m.put("couponCode", o.getCouponCode());
        m.put("discountAmount", o.getDiscountAmount());
        m.put("totalAmount", o.getFinalTotal());
        m.put("paymentMethod", o.getPaymentMethod());
        m.put("orderStatus", o.getOrderStatus());
        m.put("transactionDate", o.getTimestamp());
        return m;
    }

    private Map<String, Object> couponToMap(Coupon c) {
        return Map.of(
                "couponCode", c.getCode(),
                "discountPercentage", c.getDiscountPercentage(),
                "minimumPurchaseAmount", c.getMinOrderValue(),
                "active", c.isActive()
        );
    }

    private Map<String, Object> reviewToMap(Review r) {
        return Map.of(
                "reviewId", r.getId(),
                "gameId", r.getGameId(),
                "username", r.getUsername(),
                "rating", r.getRating(),
                "reviewText", r.getComment(),
                "createdAt", r.getTimestamp()
        );
    }

    private Map<String, Object> readJsonBody(HttpExchange exchange) throws IOException {
        try (InputStream is = exchange.getRequestBody()) {
            String body = new String(is.readAllBytes(), StandardCharsets.UTF_8);
            return JsonUtil.parseObject(body);
        }
    }

    private Map<String, String> parseQuery(String rawQuery) {
        Map<String, String> map = new HashMap<>();
        if (rawQuery == null || rawQuery.isEmpty()) return map;
        for (String pair : rawQuery.split("&")) {
            int idx = pair.indexOf('=');
            if (idx > 0) {
                String k = URLDecoder.decode(pair.substring(0, idx), StandardCharsets.UTF_8);
                String v = URLDecoder.decode(pair.substring(idx + 1), StandardCharsets.UTF_8);
                map.put(k, v);
            }
        }
        return map;
    }

    private void sendJson(HttpExchange exchange, int status, Object payload) throws IOException {
        byte[] bytes = JsonUtil.toJson(payload).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private void sendText(HttpExchange exchange, int status, String contentType, String text) throws IOException {
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", contentType + "; charset=UTF-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private String guessContentType(String path) {
        if (path.endsWith(".html")) return "text/html; charset=UTF-8";
        if (path.endsWith(".css")) return "text/css; charset=UTF-8";
        if (path.endsWith(".js")) return "application/javascript; charset=UTF-8";
        if (path.endsWith(".json")) return "application/json; charset=UTF-8";
        if (path.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }
}
