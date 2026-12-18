<?php

namespace App\Support;

class IpMasker
{
    public static function mask(?string $ip): string
    {
        if (! $ip) {
            return '0.0.xx.xx';
        }

        if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
            $parts = explode('.', $ip);
            if (count($parts) === 4) {
                return "{$parts[0]}.{$parts[1]}.xx.xx";
            }
        }

        if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) {
            $segments = explode(':', $ip);

            return ($segments[0] ?? '0').':'.($segments[1] ?? '0').':xxxx:xxxx';
        }

        return 'xx.xx.xx.xx';
    }
}
