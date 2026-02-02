<?php

namespace App\Enums;

enum PaymentMethodEnum: int
{
    case CREDIT_CARD = 1;
    case PIX = 2;
    case BANK_TICKET = 3;
}
