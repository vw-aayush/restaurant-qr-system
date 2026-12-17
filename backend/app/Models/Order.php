<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class Order extends Model
{
    // Admin / staff API response ma token na jay
    protected $hidden = ['tracking_token'];

    protected static function booted(): void
    {
        static::creating(function (Order $order) {
            $order->tracking_token = Str::random(40);
        });
    }

    protected $fillable = [
        'table_id',
        'session_id',
        'customer_name',
        'customer_phone',
        'total_amount',
        'status',
        'special_instructions',
        'preparing_at',
        'ready_at',
        'completed_at',
        'estimated_preparation_minutes',
        'payment_method',
        'payment_status',
        'transaction_id',
        'paid_at',
        'picked_up_by',
        'picked_up_at',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function extraItems(): HasMany
    {
        return $this->hasMany(OrderExtraItem::class);
    }

    public function restaurantTable(): BelongsTo
    {
        return $this->belongsTo(RestaurantTable::class, 'table_id');
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'picked_up_by');
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(RestaurantTableSession::class, 'session_id');
    }

    public function paymentOrder(): HasOne
    {
        return $this->hasOne(PaymentOrder::class, 'order_id');
    }

    protected function casts(): array
    {
        return [
            'preparing_at' => 'datetime',
            'ready_at' => 'datetime',
            'completed_at' => 'datetime',
            'paid_at' => 'datetime',
            'picked_up_at' => 'datetime',
        ];
    }
}
