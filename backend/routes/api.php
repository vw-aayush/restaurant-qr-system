
<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\RestaurantTableController;
use App\Http\Controllers\Api\FoodCategoryController;
use App\Http\Controllers\Api\FoodItemController;
use App\Http\Controllers\Api\CustomerMenuController;
use App\Http\Controllers\Api\CustomerOrderController;
use App\Http\Controllers\Api\AdminOrderController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\StaffController;
use App\Http\Controllers\Api\StaffOrderController;


// ==========================================
// AUTHENTICATION
// ==========================================

// Public routes
Route::post('/register-admin', [AuthController::class, 'registerAdmin']);
Route::post('/login', [AuthController::class, 'login']);

// Authenticated routes
Route::middleware('auth:sanctum')->group(function () {

    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/user', [AuthController::class, 'user']);

    // Admin creates Staff / Kitchen Staff
    Route::post('/admin/staff/register', [AuthController::class, 'registerStaff'])
        ->middleware('role:admin');

});


// ==========================================
// API CONNECTION TEST
// ==========================================

Route::get('/test', function () {
    return response()->json([
        'success' => true,
        'message' => 'Restaurant QR API Connected Successfully!'
    ]);
});


// ==========================================
// CUSTOMER MENU
// ==========================================

Route::get('/customer/menu/{token}', [CustomerMenuController::class, 'show']);


// ==========================================
// CUSTOMER ORDERS
// ==========================================

Route::post('/customer/orders', [CustomerOrderController::class, 'store']);
Route::get('/customer/orders/{id}', [CustomerOrderController::class, 'show']);


// ==========================================
// ADMIN + KITCHEN STAFF ORDER ROUTES
// ==========================================

Route::middleware(['auth:sanctum', 'role:admin,kitchen_staff'])->group(function () {

    // Kitchen Display - View Orders
    Route::get('/admin/orders', [AdminOrderController::class, 'index']);

    // Kitchen / Admin - Update Order Status
    Route::put('/admin/orders/{id}/status', [AdminOrderController::class, 'updateStatus']);

});


// ==========================================
// ADMIN ONLY ROUTES
// ==========================================

Route::middleware(['auth:sanctum', 'role:admin'])->group(function () {

    // RESTAURANT TABLES
    Route::prefix('tables')->group(function () {

        Route::get('/', [RestaurantTableController::class, 'index']);
        Route::post('/', [RestaurantTableController::class, 'store']);
        Route::get('/{id}', [RestaurantTableController::class, 'show']);
        Route::put('/{id}', [RestaurantTableController::class, 'update']);
        Route::delete('/{id}', [RestaurantTableController::class, 'destroy']);

        // QR Code
        Route::get('/{id}/qr', [RestaurantTableController::class, 'qrCode']);
        Route::get('/{id}/qr/download', [RestaurantTableController::class, 'downloadQrCode']);

    });

    // FOOD CATEGORIES
    Route::apiResource('categories', FoodCategoryController::class);

    // FOOD ITEMS
    Route::apiResource('food-items', FoodItemController::class);

    // Single Order Details - Admin Only
    Route::get('/admin/orders/{id}', [AdminOrderController::class, 'show']);

    // ANALYTICS
    Route::get('/admin/analytics', [AnalyticsController::class, 'index']);

    // PAYMENTS
    Route::get('/admin/payments', [PaymentController::class, 'index']);
    Route::put('/admin/payments/{id}', [PaymentController::class, 'update']);

    // STAFF MANAGEMENT
    Route::apiResource('admin/staff', StaffController::class);

});



// ==========================================
// STAFF ORDER MANAGEMENT
// ==========================================

Route::middleware(['auth:sanctum', 'role:admin,staff'])
    ->prefix('staff/orders')
    ->group(function () {

        // View Orders
        Route::get('/', [StaffOrderController::class, 'index']);

        Route::get('/available', [StaffOrderController::class, 'available']);

        // View My Orders
        Route::get('/my-orders/{staffId}', [StaffOrderController::class, 'myOrders']);

        // Pickup Order
        Route::post('/{id}/pickup', [StaffOrderController::class, 'pickup']);

        // Deliver Order
        Route::put('/{id}/deliver', [StaffOrderController::class, 'deliver']);

    });