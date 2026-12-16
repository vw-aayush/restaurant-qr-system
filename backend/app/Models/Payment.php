<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Payment extends Model
{
    protected $fillable = [
        'session_id',
        'receipt_number',
        'payment_method',
        'bill_amount',
        'cash_received',
        'tip_amount',
        'change_returned',
        'received_by',
        'paid_at',
    ];

    protected $casts = [
        'bill_amount' => 'decimal:2',
        'cash_received' => 'decimal:2',
        'tip_amount' => 'decimal:2',
        'change_returned' => 'decimal:2',
        'paid_at' => 'datetime',
    ];

    public function session(): BelongsTo
    {
        return $this->belongsTo(
            RestaurantTableSession::class,
            'session_id'
        );
    }

    public function paymentOrders(): HasMany
    {
        return $this->hasMany(PaymentOrder::class, 'payment_id');
    }

    public function receivedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }
}

