package com.gamegrid.database;

import com.gamegrid.exception.DatabaseException;
import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.MongoException;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoDatabase;
import org.bson.Document;

import java.util.concurrent.TimeUnit;

/**
 * Centralized MongoDB connection manager.
 * Reuses a single MongoClient across the application lifecycle and reads settings from environment variables.
 */
public final class MongoConnectionManager {
    public static final String DEFAULT_URI = "mongodb://localhost:27017";
    public static final String DEFAULT_DATABASE = "gamegrid";

    private static final String ENV_URI = "MONGODB_URI";
    private static final String ENV_DATABASE = "MONGODB_DATABASE";

    private static MongoClient mongoClient;
    private static String activeUri;
    private static String activeDatabaseName;
    private static boolean shutdownHookRegistered = false;

    private MongoConnectionManager() {}

    public static synchronized String getMongoUri() {
        String env = System.getenv(ENV_URI);
        return (env != null && !env.trim().isEmpty()) ? env.trim() : DEFAULT_URI;
    }

    public static synchronized String getDatabaseName() {
        String env = System.getenv(ENV_DATABASE);
        return (env != null && !env.trim().isEmpty()) ? env.trim() : DEFAULT_DATABASE;
    }

    public static synchronized MongoClient getClient() {
        if (mongoClient == null) {
            connect(getMongoUri(), getDatabaseName());
        }
        return mongoClient;
    }

    public static synchronized void connect(String uri, String databaseName) {
        if (uri == null || uri.trim().isEmpty()) {
            throw new DatabaseException("Invalid MongoDB URI: URI cannot be empty.");
        }
        if (databaseName == null || databaseName.trim().isEmpty()) {
            throw new DatabaseException("Invalid MongoDB database name: database name cannot be empty.");
        }

        if (mongoClient != null) {
            return;
        }

        try {
            ConnectionString connectionString = new ConnectionString(uri.trim());
            MongoClientSettings settings = MongoClientSettings.builder()
                    .applyConnectionString(connectionString)
                    .applyToClusterSettings(builder ->
                            builder.serverSelectionTimeout(5, TimeUnit.SECONDS))
                    .applyToSocketSettings(builder ->
                            builder.connectTimeout(5, TimeUnit.SECONDS)
                                   .readTimeout(10, TimeUnit.SECONDS))
                    .build();

            mongoClient = MongoClients.create(settings);
            activeUri = uri.trim();
            activeDatabaseName = databaseName.trim();

            if (!shutdownHookRegistered) {
                Runtime.getRuntime().addShutdownHook(new Thread(MongoConnectionManager::close));
                shutdownHookRegistered = true;
            }
        } catch (IllegalArgumentException e) {
            throw new DatabaseException(
                    "Invalid MongoDB URI '" + uri + "'. Expected format such as mongodb://localhost:27017.", e);
        } catch (MongoException e) {
            close();
            throw new DatabaseException(
                    "Failed to initialize MongoDB client for URI '" + uri + "': " + e.getMessage(), e);
        }
    }

    public static synchronized MongoDatabase getDatabase() {
        MongoClient client = getClient();
        return client.getDatabase(activeDatabaseName != null ? activeDatabaseName : getDatabaseName());
    }

    public static synchronized void verifyConnection() {
        try {
            MongoDatabase db = getDatabase();
            db.runCommand(new Document("ping", 1));
        } catch (MongoException e) {
            String uri = activeUri != null ? activeUri : getMongoUri();
            throw new DatabaseException(
                    "Cannot connect to MongoDB at '" + uri + "'. "
                            + "Please ensure MongoDB Community Server is installed and running on port 27017, "
                            + "then restart Game Grid. Details: " + e.getMessage(), e);
        }
    }

    public static synchronized void close() {
        if (mongoClient != null) {
            try {
                mongoClient.close();
            } catch (Exception ignored) {
            } finally {
                mongoClient = null;
            }
        }
    }
}
