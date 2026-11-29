package com.gamegrid.database;

import com.gamegrid.exception.DatabaseException;
import com.gamegrid.model.*;
import com.gamegrid.util.PasswordUtil;
import com.mongodb.MongoException;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.IndexOptions;
import com.mongodb.client.model.Indexes;
import org.bson.Document;

import java.time.Instant;
import java.util.*;

/**
 * Idempotent MongoDB database initializer.
 * Ensures connection, collections, indexes, and initial seed data exist without creating duplicates.
 */
public final class MongoDatabaseInitializer {
    public static final String COLLECTION_GAMES = "games";
    public static final String COLLECTION_USERS = "users";
    public static final String COLLECTION_ORDERS = "orders";
    public static final String COLLECTION_COUPONS = "coupons";
    public static final String COLLECTION_REVIEWS = "reviews";

    private MongoDatabaseInitializer() {}

    public static void initialize() {
        MongoConnectionManager.verifyConnection();
        MongoDatabase db = MongoConnectionManager.getDatabase();

        try {
            ensureCollections(db);
            ensureIndexes(db);
            seedIfEmpty(db);
        } catch (MongoException e) {
            throw new DatabaseException("MongoDB initialization failed: " + e.getMessage(), e);
        }
    }

    private static void ensureCollections(MongoDatabase db) {
        Set<String> existing = new HashSet<>();
        for (String name : db.listCollectionNames()) {
            existing.add(name);
        }
        List<String> required = List.of(
                COLLECTION_GAMES,
                COLLECTION_USERS,
                COLLECTION_ORDERS,
                COLLECTION_COUPONS,
                COLLECTION_REVIEWS
        );
        for (String col : required) {
            if (!existing.contains(col)) {
                db.createCollection(col);
            }
        }
    }

    private static void ensureIndexes(MongoDatabase db) {
        IndexOptions unique = new IndexOptions().unique(true);

        MongoCollection<Document> games = db.getCollection(COLLECTION_GAMES);
        games.createIndex(Indexes.ascending("gameId"), unique);
        games.createIndex(Indexes.ascending("title"));
        games.createIndex(Indexes.ascending("genre"));

        MongoCollection<Document> users = db.getCollection(COLLECTION_USERS);
        users.createIndex(Indexes.ascending("userId"), unique);
        users.createIndex(Indexes.ascending("username"), unique);

        MongoCollection<Document> orders = db.getCollection(COLLECTION_ORDERS);
        orders.createIndex(Indexes.ascending("orderId"), unique);
        orders.createIndex(Indexes.ascending("userId"));
        orders.createIndex(Indexes.descending("transactionDate"));

        MongoCollection<Document> coupons = db.getCollection(COLLECTION_COUPONS);
        coupons.createIndex(Indexes.ascending("couponCode"), unique);

        MongoCollection<Document> reviews = db.getCollection(COLLECTION_REVIEWS);
        reviews.createIndex(Indexes.ascending("reviewId"), unique);
        reviews.createIndex(Indexes.ascending("gameId"));
        reviews.createIndex(Indexes.ascending("userId"));
    }

    private static void seedIfEmpty(MongoDatabase db) {
        String now = Instant.now().toString();

        MongoCollection<Document> gamesCol = db.getCollection(COLLECTION_GAMES);
        if (gamesCol.countDocuments() == 0) {
            List<Document> seedGames = List.of(
                    gameToDoc(new StandardGame("G101", "The Witcher 3: Wild Hunt", Genre.RPG, "CD Projekt Red", 1999.00, 50.0, 4.9, 2015, 50.0, true), now),
                    gameToDoc(new DeluxeGame("G102", "Cyberpunk 2077: Phantom Liberty", Genre.RPG, "CD Projekt Red", 2999.00, 25.0, 4.7, 2023, 70.0, true, true, 800.0), now),
                    gameToDoc(new StandardGame("G103", "Elden Ring", Genre.RPG, "FromSoftware", 3599.00, 15.0, 4.9, 2022, 60.0, false), now),
                    gameToDoc(new EarlyAccessGame("G104", "Hades II", Genre.ACTION, "Supergiant Games", 1499.00, 0.0, 4.8, 2024, 10.0, "v0.9.1-beta", 10.0), now),
                    gameToDoc(new DeluxeGame("G105", "Baldur's Gate 3 Collector", Genre.RPG, "Larian Studios", 3999.00, 10.0, 5.0, 2023, 122.0, true, true, 1000.0), now),
                    gameToDoc(new StandardGame("G106", "Hollow Knight", Genre.INDIE, "Team Cherry", 699.00, 50.0, 4.9, 2017, 9.0, true), now),
                    gameToDoc(new StandardGame("G107", "Grand Theft Auto V", Genre.ACTION, "Rockstar Games", 1999.00, 60.0, 4.8, 2015, 95.0, false), now),
                    gameToDoc(new EarlyAccessGame("G108", "No Rest for the Wicked", Genre.ACTION, "Moon Studios", 1999.00, 10.0, 4.4, 2024, 35.0, "v0.3-preview", 10.0), now),
                    gameToDoc(new StandardGame("G109", "Stardew Valley", Genre.SIMULATION, "ConcernedApe", 699.00, 20.0, 4.9, 2016, 1.5, true), now),
                    gameToDoc(new DeluxeGame("G110", "Red Dead Redemption 2 Deluxe", Genre.ADVENTURE, "Rockstar Games", 3299.00, 65.0, 4.9, 2018, 115.0, true, true, 1200.0), now)
            );
            gamesCol.insertMany(seedGames);
        }

        MongoCollection<Document> usersCol = db.getCollection(COLLECTION_USERS);
        if (usersCol.countDocuments() == 0) {
            Admin admin = new Admin("U001", "admin", "admin@gamegrid.com", PasswordUtil.hash("admin123"), "Store Operations");

            Customer john = new Customer("U002", "gamer_john", "john@email.com", PasswordUtil.hash("pass123"), 10000.00);
            john.addOwnedGame("G101");
            john.addOwnedGame("G106");
            john.addToWishlist("G102");
            john.addToWishlist("G103");

            Customer sam = new Customer("U003", "cyber_sam", "sam@email.com", PasswordUtil.hash("pass123"), 5000.00);
            sam.addOwnedGame("G103");
            sam.addToWishlist("G104");

            usersCol.insertMany(List.of(
                    userToDoc(admin, now),
                    userToDoc(john, now),
                    userToDoc(sam, now)
            ));
        }

        MongoCollection<Document> couponsCol = db.getCollection(COLLECTION_COUPONS);
        if (couponsCol.countDocuments() == 0) {
            couponsCol.insertMany(List.of(
                    couponToDoc(new Coupon("WELCOME20", 20.0, 999.0, true), now),
                    couponToDoc(new Coupon("SUMMER50", 50.0, 1999.0, true), now),
                    couponToDoc(new Coupon("GRID10", 10.0, 0.0, true), now),
                    couponToDoc(new Coupon("LEVELUP15", 15.0, 1499.0, true), now)
            ));
        }

        MongoCollection<Document> ordersCol = db.getCollection(COLLECTION_ORDERS);
        if (ordersCol.countDocuments() == 0) {
            Document ord1 = new Document()
                    .append("orderId", "ORD-9001")
                    .append("userId", "U002")
                    .append("customerUsername", "gamer_john")
                    .append("items", List.of(
                            new Document("gameId", "G101").append("title", "The Witcher 3: Wild Hunt").append("priceAtPurchase", 999.50),
                            new Document("gameId", "G106").append("title", "Hollow Knight").append("priceAtPurchase", 349.50)
                    ))
                    .append("gameTitles", List.of("The Witcher 3: Wild Hunt", "Hollow Knight"))
                    .append("subtotal", 1349.00)
                    .append("couponCode", "")
                    .append("discountAmount", 0.00)
                    .append("totalAmount", 1349.00)
                    .append("paymentMethod", "Game Grid Digital Wallet")
                    .append("orderStatus", "COMPLETED")
                    .append("transactionDate", "2026-10-25 14:32:10");

            Document ord2 = new Document()
                    .append("orderId", "ORD-9002")
                    .append("userId", "U003")
                    .append("customerUsername", "cyber_sam")
                    .append("items", List.of(
                            new Document("gameId", "G103").append("title", "Elden Ring").append("priceAtPurchase", 3059.15)
                    ))
                    .append("gameTitles", List.of("Elden Ring"))
                    .append("subtotal", 3599.00)
                    .append("couponCode", "LEVELUP15")
                    .append("discountAmount", 539.85)
                    .append("totalAmount", 3059.15)
                    .append("paymentMethod", "Credit/Debit Card (•••• 4242)")
                    .append("orderStatus", "COMPLETED")
                    .append("transactionDate", "2026-10-28 18:20:05");

            ordersCol.insertMany(List.of(ord1, ord2));
        }

        MongoCollection<Document> reviewsCol = db.getCollection(COLLECTION_REVIEWS);
        if (reviewsCol.countDocuments() == 0) {
            reviewsCol.insertMany(List.of(
                    new Document("reviewId", "REV-1").append("gameId", "G101").append("userId", "U002")
                            .append("username", "gamer_john").append("rating", 5)
                            .append("reviewText", "Masterpiece storytelling and atmosphere! 10/10.")
                            .append("createdAt", "2026-10-26 11:20"),
                    new Document("reviewId", "REV-2").append("gameId", "G103").append("userId", "U003")
                            .append("username", "cyber_sam").append("rating", 5)
                            .append("reviewText", "Incredible open world and boss mechanics. Tough but rewarding.")
                            .append("createdAt", "2026-10-29 19:15"),
                    new Document("reviewId", "REV-3").append("gameId", "G104").append("userId", "")
                            .append("username", "indie_fan").append("rating", 5)
                            .append("reviewText", "Even better combat flow than the first Hades. Phenomenal soundtrack!")
                            .append("createdAt", "2026-10-30 14:05"),
                    new Document("reviewId", "REV-4").append("gameId", "G106").append("userId", "U002")
                            .append("username", "gamer_john").append("rating", 5)
                            .append("reviewText", "Best metroidvania ever created. Silksong when?!")
                            .append("createdAt", "2026-10-27 22:30")
            ));
        }
    }

    public static Document gameToDoc(Game game, String timestamp) {
        String editionType;
        Document attrs = new Document();
        if (game instanceof DeluxeGame dg) {
            editionType = "DELUXE";
            attrs.append("seasonPassIncluded", dg.isSeasonPassIncluded())
                 .append("soundtrackIncluded", dg.isSoundtrackIncluded())
                 .append("bundlePremium", dg.getBundlePremium());
        } else if (game instanceof EarlyAccessGame eg) {
            editionType = "EARLY_ACCESS";
            attrs.append("buildVersion", eg.getBuildVersion())
                 .append("earlySupporterDiscount", eg.getEarlySupporterDiscount());
        } else {
            editionType = "STANDARD";
            boolean drmFree = (game instanceof StandardGame sg) && sg.isIncludesDrmFreeCopy();
            attrs.append("includesDrmFreeCopy", drmFree);
        }

        return new Document("gameId", game.getId().toUpperCase())
                .append("title", game.getTitle())
                .append("description", game.getDetailsSummary())
                .append("genre", game.getGenre().name())
                .append("publisher", game.getPublisher())
                .append("basePrice", game.getBasePrice())
                .append("discountPercentage", game.getDiscountPercentage())
                .append("finalPrice", game.calculateFinalPrice())
                .append("rating", game.getRating())
                .append("releaseYear", game.getReleaseYear())
                .append("sizeGb", game.getSizeGb())
                .append("editionType", editionType)
                .append("editionAttributes", attrs)
                .append("createdAt", timestamp)
                .append("updatedAt", timestamp);
    }

    public static Document userToDoc(User user, String timestamp) {
        Document doc = new Document("userId", user.getId())
                .append("username", user.getUsername())
                .append("email", user.getEmail())
                .append("passwordHash", PasswordUtil.hash(user.getPassword()))
                .append("role", user.getRole())
                .append("createdAt", timestamp)
                .append("updatedAt", timestamp);

        if (user instanceof Customer c) {
            doc.append("walletBalance", c.getWalletBalance())
               .append("ownedGames", new ArrayList<>(c.getOwnedGameIds()))
               .append("wishlist", new ArrayList<>(c.getWishlistGameIds()));
        } else if (user instanceof Admin a) {
            doc.append("department", a.getDepartment())
               .append("canManageCatalog", a.isCanManageCatalog());
        }
        return doc;
    }

    public static Document couponToDoc(Coupon c, String timestamp) {
        return new Document("couponCode", c.getCode())
                .append("discountPercentage", c.getDiscountPercentage())
                .append("minimumPurchaseAmount", c.getMinOrderValue())
                .append("active", c.isActive())
                .append("createdAt", timestamp);
    }
}
