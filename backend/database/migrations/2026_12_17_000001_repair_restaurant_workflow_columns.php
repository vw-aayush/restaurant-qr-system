<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('food_categories') && !Schema::hasColumn('food_categories', 'image')) {
            Schema::table('food_categories', function (Blueprint $table) {
                $table->string('image')->nullable();
            });
        }

        if (Schema::hasTable('orders')) {
            Schema::table('orders', function (Blueprint $table) {
                if (!Schema::hasColumn('orders', 'special_instructions')) {
                    $table->text('special_instructions')->nullable();
                }

                if (!Schema::hasColumn('orders', 'picked_up_by')) {
                    $table->foreignId('picked_up_by')
                        ->nullable()
                        ->constrained('staff')
                        ->nullOnDelete();
                }

                if (!Schema::hasColumn('orders', 'picked_up_at')) {
                    $table->timestamp('picked_up_at')->nullable();
                }
            });
        }

        if (Schema::hasTable('restaurant_table_sessions')) {
            Schema::table('restaurant_table_sessions', function (Blueprint $table) {
                if (!Schema::hasColumn('restaurant_table_sessions', 'bill_generated_at')) {
                    $table->timestamp('bill_generated_at')->nullable();
                }

                if (!Schema::hasColumn('restaurant_table_sessions', 'bill_generated_by')) {
                    $table->foreignId('bill_generated_by')
                        ->nullable()
                        ->constrained('users')
                        ->nullOnDelete();
                }
            });
        }
    }

    public function down(): void
    {
        // Intentionally non-destructive: this repair migration may be applied
        // to databases that already contain production data.
    }
};
