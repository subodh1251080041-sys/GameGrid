package com.gamegrid.repository;

import com.gamegrid.database.MongoConnectionManager;
import com.gamegrid.database.MongoDatabaseInitializer;
import com.gamegrid.exception.DatabaseException;
import com.gamegrid.model.Admin;
import com.gamegrid.model.Customer;
import com.gamegrid.model.User;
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
import java.util.regex.Pattern;

/**
 * MongoDB-backed repository for User accounts (Customers & Admins).
 */
public class UserRepository implements Repository<User, String> {

    public UserRepository() {
    }

    public UserRepository(String ignoredLegacyPath) {
    }

    private MongoCollection<Document> collection() {
        return MongoConnectionManager.getDatabase()
                .getCollection(MongoDatabaseInitializer.COLLECTION_USERS);
    }

    @Override
    public synchronized void save(User entity) {
        if (entity == null) return;
        try {
            Document existing = collection().find(Filters.eq("userId", entity.getId())).first();
            String now = Instant.now().toString();
            Document doc = MongoDatabaseInitializer.userToDoc(entity, now);
            if (existing != null && existing.getString("createdAt") != null) {
                doc.put("createdAt", existing.getString("createdAt"));
            }
            collection().replaceOne(
                    Filters.eq("userId", entity.getId()),
                    doc,
                    new ReplaceOptions().upsert(true)
            );
        } catch (MongoException e) {
            throw new DatabaseException("Failed to save user '" + entity.getUsername() + "' to MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized Optional<User> findById(String id) {
        if (id == null || id.trim().isEmpty()) return Optional.empty();
        try {
            Document doc = collection().find(
                    Filters.regex("userId", "^" + Pattern.quote(id.trim()) + "$", "i")
            ).first();
            return Optional.ofNullable(docToUser(doc));
        } catch (MongoException e) {
            throw new DatabaseException("Failed to query user by ID from MongoDB: " + e.getMessage(), e);
        }
    }

    public synchronized Optional<User> findByUsername(String username) {
        if (username == null || username.trim().isEmpty()) return Optional.empty();
        try {
            Document doc = collection().find(
                    Filters.regex("username", "^" + Pattern.quote(username.trim()) + "$", "i")
            ).first();
            return Optional.ofNullable(docToUser(doc));
        } catch (MongoException e) {
            throw new DatabaseException("Failed to query user by username from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized List<User> findAll() {
        try {
            List<User> users = new ArrayList<>();
            for (Document doc : collection().find()) {
                User u = docToUser(doc);
                if (u != null) {
                    users.add(u);
                }
            }
            return users;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to load users from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized boolean deleteById(String id) {
        if (id == null || id.trim().isEmpty()) return false;
        try {
            DeleteResult result = collection().deleteOne(
                    Filters.regex("userId", "^" + Pattern.quote(id.trim()) + "$", "i")
            );
            return result.getDeletedCount() > 0;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to delete user from MongoDB: " + e.getMessage(), e);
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

    private User docToUser(Document doc) {
        if (doc == null) return null;
        try {
            String role = doc.getString("role");
            String id = doc.getString("userId");
            String username = doc.getString("username");
            String email = doc.getString("email");
            String passwordHash = doc.getString("passwordHash");
            if (passwordHash == null) {
                passwordHash = doc.getString("password");
            }

            if ("ADMIN".equalsIgnoreCase(role)) {
                String dept = doc.getString("department");
                return new Admin(id, username, email, passwordHash, dept);
            } else {
                Object balObj = doc.get("walletBalance");
                double balance = (balObj instanceof Number n) ? n.doubleValue() : 0.0;
                Customer customer = new Customer(id, username, email, passwordHash, balance);

                List<String> owned = doc.getList("ownedGames", String.class);
                if (owned != null) {
                    for (String gameId : owned) {
                        customer.addOwnedGame(gameId);
                    }
                }
                List<String> wishlist = doc.getList("wishlist", String.class);
                if (wishlist != null) {
                    for (String gameId : wishlist) {
                        customer.addToWishlist(gameId);
                    }
                }
                return customer;
            }
        } catch (Exception e) {
            throw new DatabaseException("Invalid user document in MongoDB: " + doc.toJson(), e);
        }
    }
}
