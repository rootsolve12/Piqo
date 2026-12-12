package app.orin

import app.orin.data.countLastWeek
import java.time.Instant
import org.junit.Assert.assertEquals
import org.junit.Test

class RecapTest {
    private val now = Instant.parse("2026-12-12T12:00:00Z")

    @Test fun countsOnlyTheLastSevenDays() {
        val dates = listOf("2026-12-11T10:00:00+00:00", "2026-12-06T13:00:00+00:00", "2026-12-04T10:00:00+00:00", "2026-12-20T10:00:00+00:00")
        assertEquals(2, countLastWeek(dates, now))
    }

    @Test fun skipsMissingAndUnreadableValues() {
        assertEquals(0, countLastWeek(listOf(null, "not a date"), now))
    }
}
