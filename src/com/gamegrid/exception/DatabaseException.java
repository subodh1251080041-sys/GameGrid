package com.gamegrid.exception;

/**
 * Unchecked exception thrown when a MongoDB connection, initialization, or persistence error occurs.
 */
public class DatabaseException extends RuntimeException {
    public DatabaseException(String message) {
        super(message);
    }

    public DatabaseException(String message, Throwable cause) {
        super(message, cause);
    }
}
