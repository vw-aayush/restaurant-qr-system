<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\FoodItem;

class FoodCategory extends Model
{
    protected $fillable = [
        'name',
    ];

    // One category has many food items
    public function foodItems()
    {
        return $this->hasMany(FoodItem::class, 'category_id');
    }
}