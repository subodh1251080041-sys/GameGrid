package com.gamegrid.repository;

import com.gamegrid.database.MongoConnectionManager;
import com.gamegrid.database.MongoDatabaseInitializer;
import com.gamegrid.exception.DatabaseException;
import com.gamegrid.model.Review;
import com.mongodb.MongoException;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.mongodb.client.result.DeleteResult;
import org.bson.Document;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * MongoDB-backed repository for customer ratings and reviews.
 */
public class ReviewRepository implements Repository<Review, String> {

    public ReviewRepository() {
    }

    public ReviewRepository(String ignoredLegacyPath) {
    }

    private MongoCollection<Document> collection() {
        return MongoConnectionManager.getDatabase()
                .getCollection(MongoDatabaseInitializer.COLLECTION_REVIEWS);
    }

    private MongoCollection<Document> usersCollection() {
        return MongoConnectionManager.getDatabase()
                .getCollection(MongoDatabaseInitializer.COLLECTION_USERS);
    }

    @Override
    public synchronized void save(Review entity) {
        if (entity == null) return;
        try {
            String userId = "";
            if (entity.getUsername() != null && !entity.getUsername().isEmpty()) {
                Document userDoc = usersCollection().find(
                        Filters.regex("username", "^" + Pattern.quote(entity.getUsername()) + "$", "i")
                ).first();
                if (userDoc != null && userDoc.getString("userId") != null) {
                    userId = userDoc.getString("userId");
                }
            }

            Document doc = new Document("reviewId", entity.getId())
                    .append("gameId", entity.getGameId().toUpperCase())
                    .append("userId", userId)
                    .append("username", entity.getUsername())
                    .append("rating", entity.getRating())
                    .append("reviewText", entity.getComment())
                    .append("createdAt", entity.getTimestamp());

            collection().replaceOne(
                    Filters.eq("reviewId", entity.getId()),
                    doc,
                    new ReplaceOptions().upsert(true)
            );
        } catch (MongoException e) {
            throw new DatabaseException("Failed to save review '" + entity.getId() + "' to MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized Optional<Review> findById(String id) {
        if (id == null || id.trim().isEmpty()) return Optional.empty();
        try {
            Document doc = collection().find(
                    Filters.regex("reviewId", "^" + Pattern.quote(id.trim()) + "$", "i")
            ).first();
            return Optional.ofNullable(docToReview(doc));
        } catch (MongoException e) {
            throw new DatabaseException("Failed to query review from MongoDB: " + e.getMessage(), e);
        }
    }

    public synchronized List<Review> findByGameId(String gameId) {
        if (gameId == null || gameId.trim().isEmpty()) return new ArrayList<>();
        try {
            List<Review> result = new ArrayList<>();
            for (Document doc : collection().find(Filters.eq("gameId", gameId.trim().toUpperCase()))) {
                Review r = docToReview(doc);
                if (r != null) {
                    result.add(r);
                }
            }
            return result;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to load reviews for game '" + gameId + "' from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized List<Review> findAll() {
        try {
            List<Review> result = new ArrayList<>();
            for (Document doc : collection().find()) {
                Review r = docToReview(doc);
                if (r != null) {
                    result.add(r);
                }
            }
            return result;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to load reviews from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized boolean deleteById(String id) {
        if (id == null || id.trim().isEmpty()) return false;
        try {
            DeleteResult result = collection().deleteOne(
                    Filters.regex("reviewId", "^" + Pattern.quote(id.trim()) + "$", "i")
            );
            return result.getDeletedCount() > 0;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to delete review from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized boolean existsById(String id) {
        return findById(id).isPresent();
    }

    @Override
    public synchronized void flush() {
        // MongoDB writes are persisted immediately per operation.
    }

    @Override
    public synchronized void reload() {
        // Queries read live state directly from MongoDB.
    }

    private Review docToReview(Document doc) {
        if (doc == null) return null;
        try {
            String id = doc.getString("reviewId");
            String gameId = doc.getString("gameId");
            String username = doc.getString("username");
            int rating = doc.getInteger("rating", 5);
            String comment = doc.getString("reviewText");
            String createdAt = doc.getString("createdAt");
            return new Review(id, gameId, username, rating, comment, createdAt);
        } catch (Exception e) {
            throw new DatabaseException("Invalid review document in MongoDB: " + doc.toJson(), e);
        }
    }
}
