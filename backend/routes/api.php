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
use App\Http\Controllers\Api\ExtraItemController;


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
// Token URL ma nahi, request body ma jay (logs ma token na dekhay)
Route::post('/customer/menu', [CustomerMenuController::class, 'showByToken']);


// ==========================================
// CUSTOMER ORDERS
// ==========================================

Route::post('/customer/orders', [CustomerOrderController::class, 'store']);
Route::get('/customer/orders/{trackingToken}', [CustomerOrderController::class, 'show']);


// ==========================================
// ADMIN + KITCHEN STAFF ORDER ROUTES
// ==========================================

Route::middleware(['auth:sanctum', 'role:admin,kitchen_staff'])->group(function () {

    Route::get('/admin/orders', [AdminOrderController::class, 'index']);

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
        Route::post('/{id}/qr/regenerate', [RestaurantTableController::class, 'regenerateQr']);

    });

    // FOOD CATEGORIES
    Route::apiResource('categories', FoodCategoryController::class);

    // FOOD ITEMS
    Route::apiResource('food-items', FoodItemController::class);

    // EXTRA ITEMS
    Route::apiResource('extra-items', ExtraItemController::class);

    // Single Order Details
    Route::get('/admin/orders/{id}', [AdminOrderController::class, 'show']);

    // Edit / Delete Order
    Route::put('/admin/orders/{id}', [AdminOrderController::class, 'update']);
    Route::delete('/admin/orders/{id}', [AdminOrderController::class, 'destroy']);

    // ANALYTICS
    Route::get('/admin/analytics', [AnalyticsController::class, 'index']);

    // STAFF MANAGEMENT
    Route::apiResource('admin/staff', StaffController::class);

});



// ==========================================
// ADMIN + STAFF PAYMENT COLLECTION ROUTES
// ==========================================

Route::middleware(['auth:sanctum', 'role:admin,staff'])
    ->prefix('admin/payments')
    ->group(function () {

        // Active Sessions with Pending Payments
        Route::get('/active-sessions', [
            PaymentController::class,
            'activeSessions'
        ]);

        // Generate Combined Bill
        Route::get('/session/{sessionId}/bill', [
            PaymentController::class,
            'bill'
        ]);

        // Confirm Cash Payment
        Route::post('/session/{sessionId}/confirm', [
            PaymentController::class,
            'confirm'
        ]);

        // Get Payment Receipt
        Route::get('/{paymentId}/receipt', [
            PaymentController::class,
            'receipt'
        ]);
    });


// ==========================================
// ADMIN ONLY PAYMENT REPORTS
// ==========================================

Route::middleware(['auth:sanctum', 'role:admin'])
    ->prefix('admin/payments')
    ->group(function () {

        // Admin generates the combined bill for staff collection.
        Route::post('/session/{sessionId}/generate-bill', [
            PaymentController::class,
            'generateBill'
        ]);

        // Payment History
        Route::get('/history', [
            PaymentController::class,
            'history'
        ]);

        // Daily Payment Summary
        Route::get('/summary', [
            PaymentController::class,
            'summary'
        ]);
    });


// ==========================================
// STAFF ORDER MANAGEMENT
// ==========================================

Route::middleware(['auth:sanctum', 'role:admin,staff'])
    ->prefix('staff/orders')
    ->group(function () {

        Route::get('/', [StaffOrderController::class, 'index']);

        Route::get('/available', [StaffOrderController::class, 'available']);

        Route::get('/my-orders/{staffId}', [StaffOrderController::class, 'myOrders']);

        Route::post('/{id}/pickup', [StaffOrderController::class, 'pickup']);

        Route::put('/{id}/deliver', [StaffOrderController::class, 'deliver']);

    });
