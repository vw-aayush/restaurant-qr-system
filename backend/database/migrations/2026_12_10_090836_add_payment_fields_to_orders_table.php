<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
   public function up(): void
{
    Schema::table('orders', function (Blueprint $table) {
        $table->string('payment_method')
            ->default('cash');

        $table->string('payment_status')
            ->default('pending');

        $table->string('transaction_id')
            ->nullable();

        $table->timestamp('paid_at')
            ->nullable();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
{
    Schema::table('orders', function (Blueprint $table) {
        $table->dropColumn([
            'payment_method',
            'payment_status',
            'transaction_id',
            'paid_at'
        ]);
    });
}
};
