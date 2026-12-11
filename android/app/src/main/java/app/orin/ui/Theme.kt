package app.orin.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// Colors ported from the Orin atlas student shell (src/index.css on the web).
private val Scheme = lightColorScheme(
    primary = Color(0xFF5A3FE0),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFF2EFFF),
    onPrimaryContainer = Color(0xFF4A31BD),
    background = Color(0xFFFAFAFC),
    onBackground = Color(0xFF14131F),
    surface = Color.White,
    onSurface = Color(0xFF14131F),
    outline = Color(0xFFE2E0EA),
    error = Color(0xFFC62828),
)

@Composable
fun OrinTheme(content: @Composable () -> Unit) = MaterialTheme(colorScheme = Scheme, content = content)
