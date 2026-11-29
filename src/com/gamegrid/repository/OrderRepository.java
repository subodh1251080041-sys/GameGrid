package com.gamegrid.repository;

import com.gamegrid.database.MongoConnectionManager;
import com.gamegrid.database.MongoDatabaseInitializer;
import com.gamegrid.exception.DatabaseException;
import com.gamegrid.model.Order;
import com.mongodb.MongoException;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.mongodb.client.model.Sorts;
import com.mongodb.client.result.DeleteResult;
import org.bson.Document;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * MongoDB-backed repository for customer order history and store transaction logs.
 */
public class OrderRepository implements Repository<Order, String> {

    public OrderRepository() {
    }

    public OrderRepository(String ignoredLegacyPath) {
    }

    private MongoCollection<Document> collection() {
        return MongoConnectionManager.getDatabase()
                .getCollection(MongoDatabaseInitializer.COLLECTION_ORDERS);
    }

    @Override
    public synchronized void save(Order entity) {
        if (entity == null) return;
        try {
            Document doc = orderToDoc(entity);
            collection().replaceOne(
                    Filters.eq("orderId", entity.getOrderId()),
                    doc,
                    new ReplaceOptions().upsert(true)
            );
        } catch (MongoException e) {
            throw new DatabaseException("Failed to save order '" + entity.getOrderId() + "' to MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized Optional<Order> findById(String id) {
        if (id == null || id.trim().isEmpty()) return Optional.empty();
        try {
            Document doc = collection().find(
                    Filters.regex("orderId", "^" + Pattern.quote(id.trim()) + "$", "i")
            ).first();
            return Optional.ofNullable(docToOrder(doc));
        } catch (MongoException e) {
            throw new DatabaseException("Failed to query order from MongoDB: " + e.getMessage(), e);
        }
    }

    public synchronized List<Order> findByCustomerId(String customerId) {
        if (customerId == null || customerId.trim().isEmpty()) return new ArrayList<>();
        try {
            List<Order> result = new ArrayList<>();
            for (Document doc : collection()
                    .find(Filters.regex("userId", "^" + Pattern.quote(customerId.trim()) + "$", "i"))
                    .sort(Sorts.ascending("transactionDate"))) {
                Order o = docToOrder(doc);
                if (o != null) {
                    result.add(o);
                }
            }
            return result;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to load customer orders from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized List<Order> findAll() {
        try {
            List<Order> result = new ArrayList<>();
            for (Document doc : collection().find().sort(Sorts.descending("transactionDate"))) {
                Order o = docToOrder(doc);
                if (o != null) {
                    result.add(o);
                }
            }
            return result;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to load orders from MongoDB: " + e.getMessage(), e);
        }
    }

    @Override
    public synchronized boolean deleteById(String id) {
        if (id == null || id.trim().isEmpty()) return false;
        try {
            DeleteResult result = collection().deleteOne(
                    Filters.regex("orderId", "^" + Pattern.quote(id.trim()) + "$", "i")
            );
            return result.getDeletedCount() > 0;
        } catch (MongoException e) {
            throw new DatabaseException("Failed to delete order from MongoDB: " + e.getMessage(), e);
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

    public static Document orderToDoc(Order entity) {
        List<Document> itemDocs = new ArrayList<>();
        if (!entity.getItems().isEmpty()) {
            for (Order.OrderItem item : entity.getItems()) {
                itemDocs.add(new Document("gameId", item.getGameId())
                        .append("title", item.getTitle())
                        .append("priceAtPurchase", item.getPriceAtPurchase()));
            }
        } else {
            for (String title : entity.getGameTitles()) {
                itemDocs.add(new Document("gameId", "")
                        .append("title", title)
                        .append("priceAtPurchase", entity.getSubtotal()));
            }
        }

        return new Document("orderId", entity.getOrderId())
                .append("userId", entity.getCustomerId())
                .append("customerUsername", entity.getCustomerUsername())
                .append("items", itemDocs)
                .append("gameTitles", new ArrayList<>(entity.getGameTitles()))
                .append("subtotal", entity.getSubtotal())
                .append("couponCode", entity.getCouponCode())
                .append("discountAmount", entity.getDiscountAmount())
                .append("totalAmount", entity.getFinalTotal())
                .append("paymentMethod", entity.getPaymentMethod())
                .append("orderStatus", entity.getOrderStatus())
                .append("transactionDate", entity.getTimestamp());
    }

    private Order docToOrder(Document doc) {
        if (doc == null) return null;
        try {
            String orderId = doc.getString("orderId");
            String userId = doc.getString("userId");
            String username = doc.getString("customerUsername");
            List<String> gameTitles = doc.getList("gameTitles", String.class);
            List<Document> rawItems = doc.getList("items", Document.class);
            List<Order.OrderItem> items = new ArrayList<>();
            if (rawItems != null) {
                for (Document itemDoc : rawItems) {
                    String gId = itemDoc.getString("gameId");
                    String title = itemDoc.getString("title");
                    Object p = itemDoc.get("priceAtPurchase");
                    double price = (p instanceof Number n) ? n.doubleValue() : 0.0;
                    items.add(new Order.OrderItem(gId, title, price));
                    if ((gameTitles == null || gameTitles.isEmpty()) && title != null) {
                        if (gameTitles == null) gameTitles = new ArrayList<>();
                        gameTitles.add(title);
                    }
                }
            }

            double subtotal = getDouble(doc, "subtotal", 0.0);
            String couponCode = doc.getString("couponCode");
            double discountAmount = getDouble(doc, "discountAmount", 0.0);
            double totalAmount = getDouble(doc, "totalAmount", 0.0);
            String paymentMethod = doc.getString("paymentMethod");
            String orderStatus = doc.getString("orderStatus");
            String timestamp = doc.getString("transactionDate");

            return new Order(orderId, userId, username, gameTitles, items, subtotal,
                    couponCode, discountAmount, totalAmount, paymentMethod, orderStatus, timestamp);
        } catch (Exception e) {
            throw new DatabaseException("Invalid order document in MongoDB: " + doc.toJson(), e);
        }
    }

    private double getDouble(Document doc, String key, double fallback) {
        Object val = doc.get(key);
        return (val instanceof Number n) ? n.doubleValue() : fallback;
    }
}
