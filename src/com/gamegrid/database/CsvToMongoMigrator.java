package com.gamegrid.database;

import com.gamegrid.exception.DatabaseException;
import com.gamegrid.model.*;
import com.gamegrid.util.PasswordUtil;
import com.mongodb.MongoException;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.Filters;
import org.bson.Document;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;

/**
 * Dedicated CSV-to-MongoDB migration utility.
 * Explicitly triggered operation that imports legacy CSV data into MongoDB without overwriting existing records
 * and without deleting the original CSV files. Safe to run multiple times (idempotent).
 */
public class CsvToMongoMigrator {

    public static class CollectionStats {
        public int read;
        public int inserted;
        public int skippedDuplicates;
        public int failed;
    }

    public static class MigrationSummary {
        public final CollectionStats games = new CollectionStats();
        public final CollectionStats users = new CollectionStats();
        public final CollectionStats orders = new CollectionStats();
        public final CollectionStats coupons = new CollectionStats();
        public final CollectionStats reviews = new CollectionStats();
    }

    public static void main(String[] args) {
        String dataDir = (args != null && args.length > 0 && !args[0].trim().isEmpty())
                ? args[0].trim()
                : "data";

        System.out.println("============================================================");
        System.out.println("  GAME GRID — CSV TO MONGODB MIGRATION UTILITY");
        System.out.println("============================================================");
        System.out.println("Target URI      : " + MongoConnectionManager.getMongoUri());
        System.out.println("Target Database : " + MongoConnectionManager.getDatabaseName());
        System.out.println("Source CSV Dir  : " + new File(dataDir).getAbsolutePath());
        System.out.println("------------------------------------------------------------");

        try {
            MongoDatabaseInitializer.initialize();
            MigrationSummary summary = new CsvToMongoMigrator().migrateAll(dataDir);
            printSummary(summary);
        } catch (DatabaseException e) {
            System.err.println("\n[ERROR] Database failure during migration: " + e.getMessage());
            System.exit(1);
        } finally {
            MongoConnectionManager.close();
        }
    }

    public MigrationSummary migrateAll(String dataDir) {
        MongoDatabase db = MongoConnectionManager.getDatabase();
        MigrationSummary summary = new MigrationSummary();
        String base = dataDir.endsWith(File.separator) ? dataDir : dataDir + File.separator;

        migrateGames(new File(base + "games.csv"), db, summary.games);
        migrateUsers(new File(base + "users.csv"), db, summary.users);
        migrateCoupons(new File(base + "coupons.csv"), db, summary.coupons);
        migrateOrders(new File(base + "orders.csv"), db, summary.orders);
        migrateReviews(new File(base + "reviews.csv"), db, summary.reviews);

        return summary;
    }

    private void migrateGames(File file, MongoDatabase db, CollectionStats stats) {
        if (!file.exists()) return;
        MongoCollection<Document> col = db.getCollection(MongoDatabaseInitializer.COLLECTION_GAMES);
        String now = Instant.now().toString();

        for (List<String> tokens : readCsvRows(file)) {
            stats.read++;
            if (tokens.size() < 10) {
                stats.failed++;
                continue;
            }
            try {
                String type = tokens.get(0);
                String id = tokens.get(1).trim().toUpperCase();
                if (col.countDocuments(Filters.eq("gameId", id)) > 0) {
                    stats.skippedDuplicates++;
                    continue;
                }
                Game game = GameFactory.createGame(
                        type, id, tokens.get(2), Genre.fromString(tokens.get(3)), tokens.get(4),
                        Double.parseDouble(tokens.get(5)), Double.parseDouble(tokens.get(6)),
                        Double.parseDouble(tokens.get(7)), Integer.parseInt(tokens.get(8)),
                        Double.parseDouble(tokens.get(9)),
                        tokens.size() > 10 ? tokens.get(10) : "",
                        tokens.size() > 11 ? tokens.get(11) : "",
                        tokens.size() > 12 ? tokens.get(12) : ""
                );
                col.insertOne(MongoDatabaseInitializer.gameToDoc(game, now));
                stats.inserted++;
            } catch (MongoException e) {
                stats.failed++;
            } catch (Exception e) {
                stats.failed++;
            }
        }
    }

    private void migrateUsers(File file, MongoDatabase db, CollectionStats stats) {
        if (!file.exists()) return;
        MongoCollection<Document> col = db.getCollection(MongoDatabaseInitializer.COLLECTION_USERS);
        String now = Instant.now().toString();

        for (List<String> tokens : readCsvRows(file)) {
            stats.read++;
            if (tokens.size() < 5) {
                stats.failed++;
                continue;
            }
            try {
                String role = tokens.get(0);
                String id = tokens.get(1).trim();
                String username = tokens.get(2).trim();
                String email = tokens.get(3).trim();
                String rawPassword = tokens.get(4);

                if (col.countDocuments(Filters.or(
                        Filters.eq("userId", id),
                        Filters.eq("username", username)
                )) > 0) {
                    stats.skippedDuplicates++;
                    continue;
                }

                User user;
                if ("ADMIN".equalsIgnoreCase(role)) {
                    String dept = tokens.size() > 8 ? tokens.get(8) : "Store Operations";
                    user = new Admin(id, username, email, PasswordUtil.hash(rawPassword), dept);
                } else {
                    double balance = tokens.size() > 5 && !tokens.get(5).isEmpty() ? Double.parseDouble(tokens.get(5)) : 0.0;
                    Customer c = new Customer(id, username, email, PasswordUtil.hash(rawPassword), balance);
                    if (tokens.size() > 6 && !tokens.get(6).isEmpty()) {
                        for (String gId : tokens.get(6).split(";")) {
                            if (!gId.trim().isEmpty()) c.addOwnedGame(gId.trim().toUpperCase());
                        }
                    }
                    if (tokens.size() > 7 && !tokens.get(7).isEmpty()) {
                        for (String gId : tokens.get(7).split(";")) {
                            if (!gId.trim().isEmpty()) c.addToWishlist(gId.trim().toUpperCase());
                        }
                    }
                    user = c;
                }
                col.insertOne(MongoDatabaseInitializer.userToDoc(user, now));
                stats.inserted++;
            } catch (Exception e) {
                stats.failed++;
            }
        }
    }

    private void migrateCoupons(File file, MongoDatabase db, CollectionStats stats) {
        if (!file.exists()) return;
        MongoCollection<Document> col = db.getCollection(MongoDatabaseInitializer.COLLECTION_COUPONS);
        String now = Instant.now().toString();

        for (List<String> tokens : readCsvRows(file)) {
            stats.read++;
            if (tokens.size() < 4) {
                stats.failed++;
                continue;
            }
            try {
                String code = tokens.get(0).trim().toUpperCase();
                if (col.countDocuments(Filters.eq("couponCode", code)) > 0) {
                    stats.skippedDuplicates++;
                    continue;
                }
                Coupon coupon = new Coupon(
                        code,
                        Double.parseDouble(tokens.get(1)),
                        Double.parseDouble(tokens.get(2)),
                        Boolean.parseBoolean(tokens.get(3))
                );
                col.insertOne(MongoDatabaseInitializer.couponToDoc(coupon, now));
                stats.inserted++;
            } catch (Exception e) {
                stats.failed++;
            }
        }
    }

    private void migrateOrders(File file, MongoDatabase db, CollectionStats stats) {
        if (!file.exists()) return;
        MongoCollection<Document> col = db.getCollection(MongoDatabaseInitializer.COLLECTION_ORDERS);
        MongoCollection<Document> gamesCol = db.getCollection(MongoDatabaseInitializer.COLLECTION_GAMES);

        for (List<String> tokens : readCsvRows(file)) {
            stats.read++;
            if (tokens.size() < 9) {
                stats.failed++;
                continue;
            }
            try {
                String orderId = tokens.get(0).trim();
                if (col.countDocuments(Filters.eq("orderId", orderId)) > 0) {
                    stats.skippedDuplicates++;
                    continue;
                }
                String userId = tokens.get(1).trim();
                String username = tokens.get(2).trim();
                List<String> titles = new ArrayList<>();
                for (String t : tokens.get(3).split(";")) {
                    if (!t.trim().isEmpty()) titles.add(t.trim());
                }
                double subtotal = Double.parseDouble(tokens.get(4));
                double discount = Double.parseDouble(tokens.get(5));
                double finalTotal = Double.parseDouble(tokens.get(6));
                String paymentMethod = tokens.get(7).trim();
                String timestamp = tokens.get(8).trim();

                List<Order.OrderItem> items = new ArrayList<>();
                double perItemFallback = titles.isEmpty() ? finalTotal : Math.round((subtotal / titles.size()) * 100.0) / 100.0;
                for (String title : titles) {
                    Document gDoc = gamesCol.find(Filters.eq("title", title)).first();
                    String gameId = gDoc != null ? gDoc.getString("gameId") : "";
                    items.add(new Order.OrderItem(gameId, title, perItemFallback));
                }

                Order order = new Order(orderId, userId, username, titles, items, subtotal, "",
                        discount, finalTotal, paymentMethod, "COMPLETED", timestamp);
                col.insertOne(com.gamegrid.repository.OrderRepository.orderToDoc(order));
                stats.inserted++;
            } catch (Exception e) {
                stats.failed++;
            }
        }
    }

    private void migrateReviews(File file, MongoDatabase db, CollectionStats stats) {
        if (!file.exists()) return;
        MongoCollection<Document> col = db.getCollection(MongoDatabaseInitializer.COLLECTION_REVIEWS);
        MongoCollection<Document> usersCol = db.getCollection(MongoDatabaseInitializer.COLLECTION_USERS);

        for (List<String> tokens : readCsvRows(file)) {
            stats.read++;
            if (tokens.size() < 6) {
                stats.failed++;
                continue;
            }
            try {
                String reviewId = tokens.get(0).trim();
                if (col.countDocuments(Filters.eq("reviewId", reviewId)) > 0) {
                    stats.skippedDuplicates++;
                    continue;
                }
                String gameId = tokens.get(1).trim().toUpperCase();
                String username = tokens.get(2).trim();
                int rating = Math.max(1, Math.min(5, Integer.parseInt(tokens.get(3))));
                String comment = tokens.get(4).trim();
                String timestamp = tokens.get(5).trim();

                Document userDoc = usersCol.find(Filters.eq("username", username)).first();
                String userId = userDoc != null && userDoc.getString("userId") != null ? userDoc.getString("userId") : "";

                col.insertOne(new Document("reviewId", reviewId)
                        .append("gameId", gameId)
                        .append("userId", userId)
                        .append("username", username)
                        .append("rating", rating)
                        .append("reviewText", comment)
                        .append("createdAt", timestamp));
                stats.inserted++;
            } catch (Exception e) {
                stats.failed++;
            }
        }
    }

    private List<List<String>> readCsvRows(File file) {
        List<List<String>> rows = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(new FileInputStream(file), StandardCharsets.UTF_8))) {
            String line;
            boolean isHeader = true;
            while ((line = reader.readLine()) != null) {
                if (line.trim().isEmpty()) continue;
                if (isHeader) {
                    isHeader = false;
                    continue;
                }
                rows.add(parseCsvRow(line));
            }
        } catch (IOException e) {
            System.err.println("[WARN] Failed reading CSV file " + file.getName() + ": " + e.getMessage());
        }
        return rows;
    }

    private List<String> parseCsvRow(String line) {
        List<String> tokens = new ArrayList<>();
        StringBuilder sb = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '\"') {
                inQuotes = !inQuotes;
            } else if (c == ',' && !inQuotes) {
                tokens.add(sb.toString().trim());
                sb.setLength(0);
            } else {
                sb.append(c);
            }
        }
        tokens.add(sb.toString().trim());
        return tokens;
    }

    public static void printSummary(MigrationSummary summary) {
        System.out.println("\nMIGRATION SUMMARY (Existing MongoDB documents preserved, CSV files untouched):");
        System.out.printf(" %-10s | Read: %-4d | Inserted: %-4d | Skipped (Duplicates): %-4d | Failed: %-4d%n",
                "games", summary.games.read, summary.games.inserted, summary.games.skippedDuplicates, summary.games.failed);
        System.out.printf(" %-10s | Read: %-4d | Inserted: %-4d | Skipped (Duplicates): %-4d | Failed: %-4d%n",
                "users", summary.users.read, summary.users.inserted, summary.users.skippedDuplicates, summary.users.failed);
        System.out.printf(" %-10s | Read: %-4d | Inserted: %-4d | Skipped (Duplicates): %-4d | Failed: %-4d%n",
                "coupons", summary.coupons.read, summary.coupons.inserted, summary.coupons.skippedDuplicates, summary.coupons.failed);
        System.out.printf(" %-10s | Read: %-4d | Inserted: %-4d | Skipped (Duplicates): %-4d | Failed: %-4d%n",
                "orders", summary.orders.read, summary.orders.inserted, summary.orders.skippedDuplicates, summary.orders.failed);
        System.out.printf(" %-10s | Read: %-4d | Inserted: %-4d | Skipped (Duplicates): %-4d | Failed: %-4d%n",
                "reviews", summary.reviews.read, summary.reviews.inserted, summary.reviews.skippedDuplicates, summary.reviews.failed);
        System.out.println("============================================================");
    }
}
