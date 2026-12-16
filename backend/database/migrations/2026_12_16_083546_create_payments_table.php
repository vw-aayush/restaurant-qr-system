
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();

            // One payment per table session
            $table->foreignId('session_id')
                ->unique()
                ->constrained('restaurant_table_sessions')
                ->restrictOnDelete();

            $table->string('receipt_number', 50)->unique();

            // Cash payment details
            $table->string('payment_method', 30)->default('cash');

            $table->decimal('bill_amount', 10, 2);
            $table->decimal('cash_received', 10, 2);
            $table->decimal('tip_amount', 10, 2)->default(0);
            $table->decimal('change_returned', 10, 2);

            // Logged-in admin/staff who received the cash
            $table->foreignId('received_by')
                ->constrained('users')
                ->restrictOnDelete();

            $table->timestamp('paid_at');

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
