package com.gamegrid;

import com.gamegrid.database.CsvToMongoMigrator;
import com.gamegrid.database.MongoConnectionManager;
import com.gamegrid.database.MongoDatabaseInitializer;
import com.gamegrid.exception.AuthenticationException;
import com.gamegrid.exception.DatabaseException;
import com.gamegrid.model.Admin;
import com.gamegrid.model.Customer;
import com.gamegrid.model.Game;
import com.gamegrid.model.User;
import com.gamegrid.repository.*;
import com.gamegrid.service.*;
import com.gamegrid.ui.*;
import com.gamegrid.web.GameGridWebServer;

/**
 * Main Entry Point for Game Grid - A Digital Game Purchase Store.
 * Course Project demonstrating Object-Oriented Programming (OOPS) in Java.
 */
public class Main {
    private static GameRepository gameRepo;
    private static UserRepository userRepo;
    private static OrderRepository orderRepo;
    private static CouponRepository couponRepo;
    private static ReviewRepository reviewRepo;

    private static AuthService authService;
    private static CatalogService catalogService;
    private static CheckoutService checkoutService;
    private static ReviewService reviewService;

    private static Customer currentCustomer = null;

    public static void main(String[] args) {
        if (args != null && args.length > 0 && "--migrate-csv".equalsIgnoreCase(args[0])) {
            CsvToMongoMigrator.main(new String[]{"data"});
            return;
        }
        if (args != null && args.length > 0 && "--web".equalsIgnoreCase(args[0])) {
            GameGridWebServer.main(new String[0]);
            return;
        }
        try {
            initializeDependencies();
            runAppLoop();
        } catch (DatabaseException e) {
            System.err.println("\n" + ConsoleColors.RED + ConsoleColors.BOLD +
                    "[DATABASE CONNECTION ERROR] " + ConsoleColors.RESET + e.getMessage());
            System.err.println(ConsoleColors.YELLOW +
                    "Troubleshooting: Start MongoDB Community Server on mongodb://localhost:27017 " +
                    "(or set MONGODB_URI / MONGODB_DATABASE) and try again." + ConsoleColors.RESET);
        } finally {
            MongoConnectionManager.close();
        }
    }

    private static void initializeDependencies() {
        MongoDatabaseInitializer.initialize();

        gameRepo = new GameRepository();
        userRepo = new UserRepository();
        orderRepo = new OrderRepository();
        couponRepo = new CouponRepository();
        reviewRepo = new ReviewRepository();

        authService = new AuthService(userRepo);
        catalogService = new CatalogService(gameRepo);
        checkoutService = new CheckoutService(userRepo, orderRepo, couponRepo);
        reviewService = new ReviewService(reviewRepo, gameRepo);
    }

    private static void runAppLoop() {
        boolean running = true;
        while (running) {
            refreshCurrentCustomer();
            printBanner();
            System.out.println(ConsoleColors.BOLD + "MAIN MENU" + ConsoleColors.RESET);
            System.out.println(" [1] Browse Storefront Games");
            System.out.println(" [2] Purchase a Game (1-Click / Cart)");
            System.out.println(" [3] View My Game Library (Play Games)");
            System.out.println(" [4] View Total Spends & Order History");
            System.out.println(" [5] Digital Wallet & Add Funds");
            System.out.println(" [6] Sign In / Switch Account");
            System.out.println(" [7] Register New Gamer Account");
            System.out.println(" [8] Open Full Gamer Dashboard");
            System.out.println(" [0] Exit");
            System.out.println("-".repeat(60));

            int choice = InputReader.readInt("Select option", 0, 8);
            switch (choice) {
                case 1 -> browseCatalogFlow();
                case 2 -> purchaseGameFlow();
                case 3 -> viewLibraryFlow();
                case 4 -> viewTotalSpendsFlow();
                case 5 -> manageWalletFlow();
                case 6 -> loginFlow();
                case 7 -> registerFlow();
                case 8 -> openDashboardFlow();
                case 0 -> {
                    System.out.println("\n" + ConsoleColors.BRIGHT_GREEN +
                            "Thank you for visiting Game Grid! Have a great gaming day!" + ConsoleColors.RESET);
                    running = false;
                }
            }
        }
    }

    private static void printBanner() {
        System.out.println("\n" + ConsoleColors.BRIGHT_CYAN + ConsoleColors.BOLD);
        System.out.println("   ____                               ____      _     _ ");
        System.out.println("  / ___| __ _ _ __ ___   ___         / ___|_ __(_) __| |");
        System.out.println(" | |  _ / _` | '_ ` _ \\ / _ \\ _____ | |  _| '__| |/ _` |");
        System.out.println(" | |_| | (_| | | | | | |  __/|_____|| |_| | |  | | (_| |");
        System.out.println("  \\____|\\__,_|_| |_| |_|\\___|        \\____|_|  |_|\\__,_|");
        System.out.println(ConsoleColors.BRIGHT_YELLOW + "     >> NEXT-GEN DIGITAL GAME PURCHASE STORE (OOPS CP) <<" + ConsoleColors.RESET);
        if (currentCustomer != null) {
            System.out.println(ConsoleColors.BRIGHT_GREEN + "  ● Active Session: " + currentCustomer.getUsername() +
                    " | Wallet: ₹" + String.format("%.2f", currentCustomer.getWalletBalance()) +
                    " | Library: " + currentCustomer.getOwnedGameIds().size() + " games" + ConsoleColors.RESET);
        } else {
            System.out.println(ConsoleColors.DIM + "  Demo Credentials: Customer [gamer_john / pass123] | Admin [admin / admin123]" + ConsoleColors.RESET);
        }
        System.out.println("=".repeat(60));
    }

    private static void refreshCurrentCustomer() {
        if (currentCustomer != null) {
            userRepo.findByUsername(currentCustomer.getUsername()).ifPresent(u -> {
                if (u instanceof Customer c) {
                    currentCustomer = c;
                }
            });
        }
    }

    private static Customer ensureCustomerLoggedIn() {
        refreshCurrentCustomer();
        if (currentCustomer != null) {
            return currentCustomer;
        }

        System.out.println("\n" + ConsoleColors.YELLOW + "This action requires an active gamer account." + ConsoleColors.RESET);
        System.out.println(" [1] Quick Sign-In as Demo User ('gamer_john')");
        System.out.println(" [2] Sign In with Username & Password");
        System.out.println(" [3] Register a New Gamer Account");
        System.out.println(" [0] Cancel & Return to Main Menu");

        int choice = InputReader.readInt("Select option", 0, 3);
        switch (choice) {
            case 1 -> {
                try {
                    User user = authService.login("gamer_john", "pass123");
                    if (user instanceof Customer c) {
                        currentCustomer = c;
                        System.out.println(ConsoleColors.BRIGHT_GREEN + "\n✓ Signed in as gamer_john! (₹" +
                                String.format("%.2f", c.getWalletBalance()) + " wallet balance)" + ConsoleColors.RESET);
                        return currentCustomer;
                    }
                } catch (AuthenticationException e) {
                    System.out.println(ConsoleColors.RED + "Error: " + e.getMessage() + ConsoleColors.RESET);
                    InputReader.pause();
                }
            }
            case 2 -> {
                loginFlow();
                return currentCustomer;
            }
            case 3 -> {
                registerFlow();
                return currentCustomer;
            }
            case 0 -> {
                return null;
            }
        }
        return null;
    }

    private static void purchaseGameFlow() {
        Customer customer = ensureCustomerLoggedIn();
        if (customer == null) return;
        CustomerView view = new CustomerView(customer, catalogService, checkoutService, reviewService, orderRepo, userRepo);
        view.purchaseGameFlow();
        refreshCurrentCustomer();
    }

    private static void viewLibraryFlow() {
        Customer customer = ensureCustomerLoggedIn();
        if (customer == null) return;
        CustomerView view = new CustomerView(customer, catalogService, checkoutService, reviewService, orderRepo, userRepo);
        view.viewLibrary();
        refreshCurrentCustomer();
    }

    private static void viewTotalSpendsFlow() {
        Customer customer = ensureCustomerLoggedIn();
        if (customer == null) return;
        CustomerView view = new CustomerView(customer, catalogService, checkoutService, reviewService, orderRepo, userRepo);
        view.viewTotalSpends();
        refreshCurrentCustomer();
    }

    private static void manageWalletFlow() {
        Customer customer = ensureCustomerLoggedIn();
        if (customer == null) return;
        CustomerView view = new CustomerView(customer, catalogService, checkoutService, reviewService, orderRepo, userRepo);
        view.manageWallet();
        refreshCurrentCustomer();
    }

    private static void openDashboardFlow() {
        Customer customer = ensureCustomerLoggedIn();
        if (customer == null) return;
        CustomerView view = new CustomerView(customer, catalogService, checkoutService, reviewService, orderRepo, userRepo);
        view.run();
        refreshCurrentCustomer();
    }

    private static void browseCatalogFlow() {
        System.out.println("\n" + ConsoleColors.BOLD + "=== STOREFRONT CATALOG PREVIEW ===" + ConsoleColors.RESET);
        ConsoleTable table = new ConsoleTable("ID", "Game Title", "Genre", "Edition", "Final Price", "Rating", "Ownership");
        for (Game g : catalogService.getAllGames()) {
            String ownedTag = (currentCustomer != null && currentCustomer.ownsGame(g.getId()))
                    ? ConsoleColors.GREEN + "OWNED" + ConsoleColors.RESET
                    : "Available";
            table.addRow(
                    g.getId(),
                    g.getTitle(),
                    g.getGenre().name(),
                    g.getDisplayType(),
                    String.format("₹%.2f", g.calculateFinalPrice()),
                    String.format("%.1f★", g.getRating()),
                    ownedTag
            );
        }
        table.print();
        System.out.println(ConsoleColors.YELLOW + "Tip: Choose option [2] on the Main Menu to instantly purchase any game!" + ConsoleColors.RESET);
        InputReader.pause();
    }

    private static void loginFlow() {
        System.out.println("\n" + ConsoleColors.BOLD + "=== USER SIGN IN ===" + ConsoleColors.RESET);
        String username = InputReader.readNonEmptyString("Username");
        String password = InputReader.readNonEmptyString("Password");

        try {
            User user = authService.login(username, password);
            System.out.println(ConsoleColors.BRIGHT_GREEN + "\n✓ Login Successful! " + user.getDashboardGreeting() + ConsoleColors.RESET);

            if (user instanceof Customer customer) {
                currentCustomer = customer;
                CustomerView customerView = new CustomerView(customer, catalogService, checkoutService,
                        reviewService, orderRepo, userRepo);
                customerView.run();
                refreshCurrentCustomer();
            } else if (user instanceof Admin admin) {
                AdminView adminView = new AdminView(admin, catalogService, orderRepo, couponRepo, userRepo);
                adminView.run();
            }
        } catch (AuthenticationException e) {
            System.out.println(ConsoleColors.RED + "Authentication Error: " + e.getMessage() + ConsoleColors.RESET);
            InputReader.pause();
        }
    }

    private static void registerFlow() {
        System.out.println("\n" + ConsoleColors.BOLD + "=== CREATE NEW GAMER ACCOUNT ===" + ConsoleColors.RESET);
        String username = InputReader.readNonEmptyString("Choose a Username");
        String email = InputReader.readNonEmptyString("Enter Email Address");
        String password = InputReader.readNonEmptyString("Create a Password");
        double initialDeposit = InputReader.readDouble("Initial Wallet Deposit Amount (0 for none)", 0.0, 50000.0);

        try {
            Customer customer = authService.registerCustomer(username, email, password, initialDeposit);
            currentCustomer = customer;
            System.out.println(ConsoleColors.BRIGHT_GREEN + "\n✓ Welcome to Game Grid, " + customer.getUsername() + "! Account created successfully." + ConsoleColors.RESET);
            CustomerView customerView = new CustomerView(customer, catalogService, checkoutService,
                    reviewService, orderRepo, userRepo);
            customerView.run();
            refreshCurrentCustomer();
        } catch (AuthenticationException e) {
            System.out.println(ConsoleColors.RED + "Registration Error: " + e.getMessage() + ConsoleColors.RESET);
            InputReader.pause();
        }
    }
}
