package com.gamegrid.repository;

import com.gamegrid.database.MongoConnectionManager;
import com.gamegrid.database.MongoDatabaseInitializer;
import com.gamegrid.exception.DatabaseException;
import com.gamegrid.model.*;
import com.mongodb.MongoException;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.mongodb.client.result.DeleteResult;
import org.bson.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * MongoDB-backed repository for Game catalog persistence.
 * Preserves Game polymorphism (StandardGame, DeluxeGame, EarlyAccessGame).
 */
public class GameRepository implements Repository<Game, String> {

    public GameRepository() {
    }

    public GameRepository(String ignoredLegacyPath) {
    }

    private MongoCollection<Document> collection() {
        return MongoConnectionManager.getDatabase()
                .getCollection(MongoDatabaseInitializer.COLLECTION_GAMES);
    }

    @Override
    public synchronized void save(Game entity) {
        if (entity == null) return;
        try {
            String normalizedId = entity.getId().toUpperCase();
            Document existing = collection().find(Filters.eq("gameId", normalizedId)).first();
            String now = Instant.now().toString();
            Document doc = MongoDatabaseInitializer.gameToDoc(entity, now);
            if (existing != null && existing.getString("createdAt") != null) {
                doc.put("createdAt", existing.getString("createdAt"));
            }
            collection().replaceOne(
                    Filters.eq("gameId", normalizedId),
                    doc,
                    new ReplaceOptions().upsert(true)
            );
        } catch (MongoException e) {
            throw new DatabaseException("Failed to save game '" + entity.getId() + "' to MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized Optional<Game> findById(String id) {
        if (id == null || id.trim().isEmpty()) return Optional.empty();
        try {
            Document doc = collection().find(Filters.eq("gameId", id.trim().toUpperCase())).first();
            return Optional.ofNullable(docToGame(doc));
        } catch (MongoException e) {
            throw new DatabaseException("Failed to query game '" + id + "' from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized List<Game> findAll() {
        try {
            List<Game> games = new ArrayList<>();
            for (Document doc : collection().find()) {
                Game g = docToGame(doc);
                if (g != null) {
                    games.add(g);
                }
            }
            return games;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to load games from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized boolean deleteById(String id) {
        if (id == null || id.trim().isEmpty()) return false;
        try {
            DeleteResult result = collection().deleteOne(Filters.eq("gameId", id.trim().toUpperCase()));
            return result.getDeletedCount() > 0;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to delete game '" + id + "' from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized boolean existsById(String id) {
        if (id == null || id.trim().isEmpty()) return false;
        try {
            return collection().countDocuments(Filters.eq("gameId", id.trim().toUpperCase())) > 0;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to check game existence in MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized void flush() {
        // MongoDB writes are persisted immediately per operation.
    }

    @Override
    public synchronized void reload() {
        // Queries read live state directly from MongoDB.
    }

    private Game docToGame(Document doc) {
        if (doc == null) return null;
        try {
            String id = doc.getString("gameId");
            String title = doc.getString("title");
            Genre genre = Genre.fromString(doc.getString("genre"));
            String publisher = doc.getString("publisher");
            double basePrice = getDouble(doc, "basePrice", 0.0);
            double discount = getDouble(doc, "discountPercentage", 0.0);
            double rating = getDouble(doc, "rating", 4.0);
            int releaseYear = doc.getInteger("releaseYear", 2024);
            double sizeGb = getDouble(doc, "sizeGb", 10.0);
            String editionType = doc.getString("editionType");
            Document attrs = doc.get("editionAttributes", Document.class);

            if ("DELUXE".equalsIgnoreCase(editionType)) {
                boolean seasonPass = attrs != null && Boolean.TRUE.equals(attrs.getBoolean("seasonPassIncluded"));
                boolean soundtrack = attrs != null && Boolean.TRUE.equals(attrs.getBoolean("soundtrackIncluded"));
                double premium = attrs != null ? getDouble(attrs, "bundlePremium", 0.0) : 0.0;
                return new DeluxeGame(id, title, genre, publisher, basePrice, discount, rating, releaseYear, sizeGb,
                        seasonPass, soundtrack, premium);
            } else if ("EARLY_ACCESS".equalsIgnoreCase(editionType)) {
                String buildVer = attrs != null ? attrs.getString("buildVersion") : "v0.1-alpha";
                double earlyDisc = attrs != null ? getDouble(attrs, "earlySupporterDiscount", 10.0) : 10.0;
                return new EarlyAccessGame(id, title, genre, publisher, basePrice, discount, rating, releaseYear, sizeGb,
                        buildVer, earlyDisc);
            } else {
                boolean drmFree = attrs != null && Boolean.TRUE.equals(attrs.getBoolean("includesDrmFreeCopy"));
                return new StandardGame(id, title, genre, publisher, basePrice, discount, rating, releaseYear, sizeGb, drmFree);
            }
        } catch (Exception e) {
            throw new DatabaseException("Invalid game document in MongoDB: " + doc.toJson(), e);
        }
    }

    private double getDouble(Document doc, String key, double fallback) {
        Object val = doc.get(key);
        return (val instanceof Number n) ? n.doubleValue() : fallback;
    }
}
