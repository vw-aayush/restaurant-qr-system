<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('restaurant_table_sessions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('table_id')
                ->constrained('restaurant_tables')
                ->restrictOnDelete();

            $table->string('session_number', 50)->unique();

            $table->enum('status', ['active', 'closed'])
                ->default('active');

            $table->timestamp('started_at')->useCurrent();
            $table->timestamp('closed_at')->nullable();

            $table->timestamps();

            $table->index(['table_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('restaurant_table_sessions');
    }
};
