package app.orin.data

import java.time.Duration
import java.time.Instant
import java.time.OffsetDateTime

/** Counts ISO timestamps that fall in the seven days before [now]. Unreadable or missing values are skipped. */
fun countLastWeek(isoDates: List<String?>, now: Instant): Int {
    val from = now.minus(Duration.ofDays(7))
    return isoDates.count { iso ->
        val at = iso?.let { runCatching { OffsetDateTime.parse(it).toInstant() }.getOrNull() }
        at != null && !at.isBefore(from) && !at.isAfter(now)
    }
}
