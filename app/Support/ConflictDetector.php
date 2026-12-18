<?php

namespace App\Support;

use DateTimeImmutable;
use DateTimeZone;

final class ConflictDetector
{
    public const DISTANCE_M = 50.0;

    public const NEAR_DAYS = 14;

    public const POST_PAVING_DAYS = 90;

    private const EXCAVATION_TYPES = [
        'PIPA_AIR',
        'KABEL_LISTRIK',
        'FIBER_OPTIK',
        'DRAINASE',
        'LAINNYA',
    ];

    public const TIPE_LABEL = [
        'LOKASI_JADWAL' => 'Konflik lokasi & jadwal',
        'GALI_TUTUP_GALI' => 'Potensi gali-tutup-gali',
        'JADWAL_BERDEKATAN' => 'Jadwal berdekatan',
    ];

    private const MONTHS = [
        1 => 'Jan',
        2 => 'Feb',
        3 => 'Mar',
        4 => 'Apr',
        5 => 'Mei',
        6 => 'Jun',
        7 => 'Jul',
        8 => 'Agu',
        9 => 'Sep',
        10 => 'Okt',
        11 => 'Nov',
        12 => 'Des',
    ];

    /**
     * @param  array<string, mixed>  $project
     * @param  list<array<string, mixed>>  $others
     * @return list<array<string, mixed>>
     */
    public function detect(array $project, array $others): array
    {
        $project['statusPelaksanaan'] ??= 'DIRENCANAKAN';

        $conflicts = [];

        foreach ($others as $other) {
            if (($other['id'] ?? null) === ($project['id'] ?? null)) {
                continue;
            }

            $conflict = $this->detectPair($project, $other);

            if ($conflict !== null) {
                $conflicts[] = $conflict;
            }
        }

        usort($conflicts, function (array $a, array $b): int {
            $rank = [
                'LOKASI_JADWAL' => 0,
                'GALI_TUTUP_GALI' => 1,
                'JADWAL_BERDEKATAN' => 2,
            ];

            return [$rank[$a['tipe']] ?? 3, $a['jarakM'], $a['id']]
                <=> [$rank[$b['tipe']] ?? 3, $b['jarakM'], $b['id']];
        });

        return $conflicts;
    }

    /**
     * @param  array<string, mixed>  $project
     * @param  list<array<string, mixed>>  $others
     * @return list<array{label: string, tanggalMulai: string, tanggalSelesai: string, catatan: string}>
     */
    public function safeDateSuggestions(array $project, array $others, string $today): array
    {
        $status = $project['statusPelaksanaan'] ?? 'DIRENCANAKAN';

        if ($status === 'SEDANG_BERJALAN') {
            return [];
        }

        $durationSpan = max(
            0,
            $this->daysBetween($project['tanggalSelesai'], $project['tanggalMulai']),
        );

        $fastest = null;
        $fullySafe = null;

        for ($offset = 0; $offset <= 180; $offset++) {
            $start = $this->addDays($today, $offset);
            $end = $this->addDays($start, $durationSpan);
            $candidate = $project;
            $candidate['tanggalMulai'] = $start;
            $candidate['tanggalSelesai'] = $end;

            $conflicts = $this->detect($candidate, $others);
            $severe = false;

            foreach ($conflicts as $conflict) {
                if (in_array($conflict['tipe'], ['LOKASI_JADWAL', 'GALI_TUTUP_GALI'], true)) {
                    $severe = true;
                    break;
                }
            }

            if (! $severe && $fastest === null) {
                $fastest = [
                    'tanggalMulai' => $start,
                    'tanggalSelesai' => $end,
                    'yellowCount' => count($conflicts),
                ];
            }

            if ($conflicts === [] && $fullySafe === null) {
                $fullySafe = [
                    'tanggalMulai' => $start,
                    'tanggalSelesai' => $end,
                ];
            }

            if ($fastest !== null && $fullySafe !== null) {
                break;
            }
        }

        $suggestions = [];

        if ($fastest !== null) {
            $suggestions[] = [
                'label' => $fastest['yellowCount'] === 0
                    ? 'Bebas semua konflik'
                    : 'Tercepat tanpa bentrok merah/ungu',
                'tanggalMulai' => $fastest['tanggalMulai'],
                'tanggalSelesai' => $fastest['tanggalSelesai'],
                'catatan' => $fastest['yellowCount'] === 0
                    ? 'Tanpa konflik merah, ungu, maupun kuning.'
                    : 'Masih berdekatan kuning dengan '.$fastest['yellowCount'].' proyek, tanpa konflik merah atau ungu.',
            ];
        }

        if (
            $fullySafe !== null
            && ($fastest === null || $fullySafe['tanggalMulai'] !== $fastest['tanggalMulai'])
        ) {
            $suggestions[] = [
                'label' => 'Bebas semua konflik',
                'tanggalMulai' => $fullySafe['tanggalMulai'],
                'tanggalSelesai' => $fullySafe['tanggalSelesai'],
                'catatan' => 'Tanpa konflik merah, ungu, maupun kuning.',
            ];
        }

        return $suggestions;
    }

    /**
     * @param  array<string, mixed>  $a
     * @param  array<string, mixed>  $b
     * @return array<string, mixed>|null
     */
    private function detectPair(array $a, array $b): ?array
    {
        $distance = $this->polylineDistanceMeters(
            $a['koridor'] ?? [],
            $b['koridor'] ?? [],
        );

        if ($distance > self::DISTANCE_M) {
            return null;
        }

        [$first, $second] = strnatcmp((string) $a['id'], (string) $b['id']) <= 0
            ? [$a, $b]
            : [$b, $a];

        $firstActive = $this->isActive($first);
        $secondActive = $this->isActive($second);

        if (
            $firstActive
            && $secondActive
            && $this->overlaps(
                $first['tanggalMulai'],
                $first['tanggalSelesai'],
                $second['tanggalMulai'],
                $second['tanggalSelesai'],
            )
        ) {
            $overlapStart = max($first['tanggalMulai'], $second['tanggalMulai']);
            $overlapEnd = min($first['tanggalSelesai'], $second['tanggalSelesai']);
            $overlapDays = $this->daysBetween($overlapEnd, $overlapStart) + 1;

            return $this->makeConflict(
                $first,
                $second,
                'LOKASI_JADWAL',
                'TINGGI',
                $distance,
                'Irisan '.$overlapDays.' hari ('.$this->shortDate($overlapStart).' – '.$this->shortDate($overlapEnd).')',
            );
        }

        $pavingGap = $this->galiTutupGaliGap($a, $b);

        if ($pavingGap !== null) {
            return $this->makeConflict(
                $first,
                $second,
                'GALI_TUTUP_GALI',
                'UNGU',
                $distance,
                $pavingGap.' hari pasca-pengaspalan',
            );
        }

        if ($firstActive && $secondActive) {
            $gap = $this->nearGap(
                $first['tanggalMulai'],
                $first['tanggalSelesai'],
                $second['tanggalMulai'],
                $second['tanggalSelesai'],
            );

            if ($gap !== null) {
                return $this->makeConflict(
                    $first,
                    $second,
                    'JADWAL_BERDEKATAN',
                    'SEDANG',
                    $distance,
                    'Jeda '.$gap.' hari',
                );
            }
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $first
     * @param  array<string, mixed>  $second
     * @return array<string, mixed>
     */
    private function makeConflict(
        array $first,
        array $second,
        string $tipe,
        string $tingkat,
        float $distance,
        string $summary,
    ): array {
        return [
            'id' => $first['id'].'__'.$second['id'],
            'projectAId' => $first['id'],
            'projectBId' => $second['id'],
            'tipe' => $tipe,
            'tipeLabel' => self::TIPE_LABEL[$tipe],
            'tingkat' => $tingkat,
            'status' => 'BARU',
            'instansiA' => $first['instansi'],
            'instansiB' => $second['instansi'],
            'ruasJalan' => $first['ruasJalan'] === $second['ruasJalan']
                ? $first['ruasJalan']
                : $first['ruasJalan'].' / '.$second['ruasJalan'],
            'jarakM' => (int) round($distance),
            'ringkasanWaktu' => $summary,
            'center' => $this->corridorCenter($first['koridor'] ?? [], $second['koridor'] ?? []),
            'tinjauanTeknis' => null,
        ];
    }

    /**
     * @param  array<string, mixed>  $project
     */
    private function isActive(array $project): bool
    {
        return ($project['statusPelaksanaan'] ?? 'DIRENCANAKAN') !== 'SELESAI';
    }

    private function overlaps(string $startA, string $endA, string $startB, string $endB): bool
    {
        return $startA <= $endB && $startB <= $endA;
    }

    private function nearGap(string $startA, string $endA, string $startB, string $endB): ?int
    {
        if ($endA < $startB) {
            $gap = $this->daysBetween($startB, $endA);
        } elseif ($endB < $startA) {
            $gap = $this->daysBetween($startA, $endB);
        } else {
            return null;
        }

        return $gap >= 1 && $gap <= self::NEAR_DAYS ? $gap : null;
    }

    /**
     * @param  array<string, mixed>  $a
     * @param  array<string, mixed>  $b
     */
    private function galiTutupGaliGap(array $a, array $b): ?int
    {
        $aPaving = ($a['jenisPekerjaan'] ?? null) === 'PENGASPALAN';
        $bPaving = ($b['jenisPekerjaan'] ?? null) === 'PENGASPALAN';

        if ($aPaving === $bPaving) {
            return null;
        }

        $paving = $aPaving ? $a : $b;
        $excavation = $aPaving ? $b : $a;

        if (! in_array($excavation['jenisPekerjaan'] ?? null, self::EXCAVATION_TYPES, true)) {
            return null;
        }

        $gap = $this->daysBetween(
            $excavation['tanggalMulai'],
            $paving['tanggalSelesai'],
        );

        return $gap >= 1 && $gap <= self::POST_PAVING_DAYS ? $gap : null;
    }

    private function daysBetween(string $later, string $earlier): int
    {
        $laterTs = strtotime($later.' 12:00:00 UTC');
        $earlierTs = strtotime($earlier.' 12:00:00 UTC');

        if ($laterTs === false || $earlierTs === false) {
            return 0;
        }

        return (int) round(($laterTs - $earlierTs) / 86_400);
    }

    private function addDays(string $date, int $days): string
    {
        $value = DateTimeImmutable::createFromFormat(
            '!Y-m-d',
            $date,
            new DateTimeZone('UTC'),
        ) ?: new DateTimeImmutable($date, new DateTimeZone('UTC'));

        return $value
            ->modify(($days >= 0 ? '+' : '').$days.' days')
            ->format('Y-m-d');
    }

    private function shortDate(string $date): string
    {
        [$year, $month, $day] = array_map('intval', explode('-', $date));

        return $day.' '.(self::MONTHS[$month] ?? $month);
    }

    /**
     * @param  list<array{0: float|int, 1: float|int}>  $a
     * @param  list<array{0: float|int, 1: float|int}>  $b
     */
    private function polylineDistanceMeters(array $a, array $b): float
    {
        if ($a === [] || $b === []) {
            return INF;
        }

        [$refLng, $refLat] = $a[0];
        $cosLat = cos(deg2rad((float) $refLat));

        $projectPoint = function (array $point) use ($refLng, $refLat, $cosLat): array {
            return [
                ((float) $point[0] - (float) $refLng) * 111_320.0 * $cosLat,
                ((float) $point[1] - (float) $refLat) * 110_540.0,
            ];
        };

        $projectedA = array_map($projectPoint, $a);
        $projectedB = array_map($projectPoint, $b);

        $minSq = INF;

        foreach ($this->segments($projectedA) as [$a1, $a2]) {
            foreach ($this->segments($projectedB) as [$b1, $b2]) {
                if ($this->segmentsIntersect($a1, $a2, $b1, $b2)) {
                    return 0.0;
                }

                $minSq = min(
                    $minSq,
                    $this->pointSegmentDistanceSq($a1, $b1, $b2),
                    $this->pointSegmentDistanceSq($a2, $b1, $b2),
                    $this->pointSegmentDistanceSq($b1, $a1, $a2),
                    $this->pointSegmentDistanceSq($b2, $a1, $a2),
                );
            }
        }

        return sqrt(max(0.0, $minSq));
    }

    /**
     * @param  list<array{0: float, 1: float}>  $points
     * @return list<array{0: array{0: float, 1: float}, 1: array{0: float, 1: float}}>
     */
    private function segments(array $points): array
    {
        if (count($points) === 1) {
            return [[$points[0], $points[0]]];
        }

        $segments = [];

        for ($i = 0; $i < count($points) - 1; $i++) {
            $segments[] = [$points[$i], $points[$i + 1]];
        }

        return $segments;
    }

    /**
     * @param  array{0: float, 1: float}  $a
     * @param  array{0: float, 1: float}  $b
     * @param  array{0: float, 1: float}  $c
     */
    private function cross(array $a, array $b, array $c): float
    {
        return ($b[0] - $a[0]) * ($c[1] - $a[1])
            - ($b[1] - $a[1]) * ($c[0] - $a[0]);
    }

    /**
     * @param  array{0: float, 1: float}  $a
     * @param  array{0: float, 1: float}  $b
     * @param  array{0: float, 1: float}  $p
     */
    private function onSegment(array $a, array $b, array $p): bool
    {
        return min($a[0], $b[0]) - 1e-9 <= $p[0]
            && $p[0] <= max($a[0], $b[0]) + 1e-9
            && min($a[1], $b[1]) - 1e-9 <= $p[1]
            && $p[1] <= max($a[1], $b[1]) + 1e-9;
    }

    /**
     * @param  array{0: float, 1: float}  $a1
     * @param  array{0: float, 1: float}  $a2
     * @param  array{0: float, 1: float}  $b1
     * @param  array{0: float, 1: float}  $b2
     */
    private function segmentsIntersect(array $a1, array $a2, array $b1, array $b2): bool
    {
        $o1 = $this->cross($a1, $a2, $b1);
        $o2 = $this->cross($a1, $a2, $b2);
        $o3 = $this->cross($b1, $b2, $a1);
        $o4 = $this->cross($b1, $b2, $a2);
        $eps = 1e-9;

        if (
            (($o1 > $eps && $o2 < -$eps) || ($o1 < -$eps && $o2 > $eps))
            && (($o3 > $eps && $o4 < -$eps) || ($o3 < -$eps && $o4 > $eps))
        ) {
            return true;
        }

        return (abs($o1) <= $eps && $this->onSegment($a1, $a2, $b1))
            || (abs($o2) <= $eps && $this->onSegment($a1, $a2, $b2))
            || (abs($o3) <= $eps && $this->onSegment($b1, $b2, $a1))
            || (abs($o4) <= $eps && $this->onSegment($b1, $b2, $a2));
    }

    /**
     * @param  array{0: float, 1: float}  $p
     * @param  array{0: float, 1: float}  $a
     * @param  array{0: float, 1: float}  $b
     */
    private function pointSegmentDistanceSq(array $p, array $a, array $b): float
    {
        $dx = $b[0] - $a[0];
        $dy = $b[1] - $a[1];
        $lengthSq = $dx * $dx + $dy * $dy;

        if ($lengthSq <= 1e-12) {
            $px = $p[0] - $a[0];
            $py = $p[1] - $a[1];

            return $px * $px + $py * $py;
        }

        $t = (($p[0] - $a[0]) * $dx + ($p[1] - $a[1]) * $dy) / $lengthSq;
        $t = max(0.0, min(1.0, $t));
        $projX = $a[0] + $t * $dx;
        $projY = $a[1] + $t * $dy;
        $px = $p[0] - $projX;
        $py = $p[1] - $projY;

        return $px * $px + $py * $py;
    }

    /**
     * @param  list<array{0: float|int, 1: float|int}>  $a
     * @param  list<array{0: float|int, 1: float|int}>  $b
     * @return array{0: float, 1: float}
     */
    private function corridorCenter(array $a, array $b): array
    {
        $points = [...$a, ...$b];

        if ($points === []) {
            return [119.45, -5.16];
        }

        $lng = 0.0;
        $lat = 0.0;

        foreach ($points as $point) {
            $lng += (float) $point[0];
            $lat += (float) $point[1];
        }

        $count = count($points);

        return [round($lng / $count, 6), round($lat / $count, 6)];
    }
}
