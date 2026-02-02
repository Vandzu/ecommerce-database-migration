<?php

namespace App\Services;

use Carbon\Carbon;

class BankTicketGeneratorService
{
    /**
     * Gera dados simulados de boleto bancário.
     */
    public function generate(): array
    {
        $barcode = $this->generateBarcode();
        $url = $this->generateUrl($barcode);
        $expirationDate = Carbon::now()->addDays(3)->toDateString();

        return [
            'barcode' => $barcode,
            'url' => $url,
            'expiration_date' => $expirationDate,
        ];
    }

    /**
     * Gera um código de barras de 47 dígitos.
     */
    private function generateBarcode(): string
    {
        $barcode = '';
        for ($i = 0; $i < 47; $i++) {
            $barcode .= random_int(0, 9);
        }
        return $barcode;
    }

    /**
     * Gera uma URL simulada do boleto.
     */
    private function generateUrl(string $barcode): string
    {
        return 'https://fakebank.com/boleto/' . $barcode;
    }
}
