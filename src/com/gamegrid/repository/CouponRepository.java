package com.gamegrid.repository;

import com.gamegrid.database.MongoConnectionManager;
import com.gamegrid.database.MongoDatabaseInitializer;
import com.gamegrid.exception.DatabaseException;
import com.gamegrid.model.Coupon;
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
 * MongoDB-backed repository for promotional discount coupons.
 */
public class CouponRepository implements Repository<Coupon, String> {

    public CouponRepository() {
    }

    public CouponRepository(String ignoredLegacyPath) {
    }

    private MongoCollection<Document> collection() {
        return MongoConnectionManager.getDatabase()
                .getCollection(MongoDatabaseInitializer.COLLECTION_COUPONS);
    }

    @Override
    public synchronized void save(Coupon entity) {
        if (entity == null) return;
        try {
            String code = entity.getCode().trim().toUpperCase();
            Document existing = collection().find(Filters.eq("couponCode", code)).first();
            String createdAt = (existing != null && existing.getString("createdAt") != null)
                    ? existing.getString("createdAt")
                    : Instant.now().toString();
            Document doc = MongoDatabaseInitializer.couponToDoc(entity, createdAt);
            collection().replaceOne(
                    Filters.eq("couponCode", code),
                    doc,
                    new ReplaceOptions().upsert(true)
            );
        } catch (MongoException e) {
            throw new DatabaseException("Failed to save coupon '" + entity.getCode() + "' to MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized Optional<Coupon> findById(String code) {
        if (code == null || code.trim().isEmpty()) return Optional.empty();
        try {
            Document doc = collection().find(Filters.eq("couponCode", code.trim().toUpperCase())).first();
            return Optional.ofNullable(docToCoupon(doc));
        } catch (MongoException e) {
            throw new DatabaseException("Failed to query coupon '" + code + "' from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized List<Coupon> findAll() {
        try {
            List<Coupon> result = new ArrayList<>();
            for (Document doc : collection().find()) {
                Coupon c = docToCoupon(doc);
                if (c != null) {
                    result.add(c);
                }
            }
            return result;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to load coupons from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized boolean deleteById(String code) {
        if (code == null || code.trim().isEmpty()) return false;
        try {
            DeleteResult result = collection().deleteOne(Filters.eq("couponCode", code.trim().toUpperCase()));
            return result.getDeletedCount() > 0;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to delete coupon from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized boolean existsById(String code) {
        return findById(code).isPresent();
    }

    @Override
    public synchronized void flush() {
        // MongoDB writes are persisted immediately per operation.
    }

    @Override
    public synchronized void reload() {
        // Queries read live state directly from MongoDB.
    }

    private Coupon docToCoupon(Document doc) {
        if (doc == null) return null;
        try {
            String code = doc.getString("couponCode");
            Object discObj = doc.get("discountPercentage");
            double discount = (discObj instanceof Number n) ? n.doubleValue() : 0.0;
            Object minObj = doc.get("minimumPurchaseAmount");
            double minOrder = (minObj instanceof Number n) ? n.doubleValue() : 0.0;
            boolean active = Boolean.TRUE.equals(doc.getBoolean("active"));
            return new Coupon(code, discount, minOrder, active);
        } catch (Exception e) {
            throw new DatabaseException("Invalid coupon document in MongoDB: " + doc.toJson(), e);
        }
    }
}
