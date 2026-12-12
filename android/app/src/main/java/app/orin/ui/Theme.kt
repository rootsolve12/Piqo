package app.orin.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// Colors ported from the Orin atlas student shell (src/index.css on the web).
private val Scheme = lightColorScheme(
    primary = Color(0xFF6A3DF5),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFEFE9FF),
    onPrimaryContainer = Color(0xFF5628DC),
    background = Color(0xFFF8F5FF),
    onBackground = Color(0xFF14131F),
    surface = Color.White,
    onSurface = Color(0xFF14131F),
    outline = Color(0xFFE2E0EA),
    secondary = Color(0xFFFF5D8F),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFFFE6EF),
    onSecondaryContainer = Color(0xFFB8174F),
    tertiary = Color(0xFFFFB020),
    error = Color(0xFFC62828),
)

@Composable
fun OrinTheme(content: @Composable () -> Unit) = MaterialTheme(colorScheme = Scheme, content = content)
