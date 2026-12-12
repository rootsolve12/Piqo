package app.orin.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// Colors ported from the Orin atlas student shell (src/index.css on the web).
private val Scheme = lightColorScheme(
    primary = Color(0xFF7A5AF0),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFEFE8FF),
    onPrimaryContainer = Color(0xFF5628DC),
    background = Color(0xFFFBF4EA),
    onBackground = Color(0xFF2D241D),
    surface = Color(0xFFFFFCF7),
    onSurface = Color(0xFF2D241D),
    outline = Color(0xFFEADCC8),
    secondary = Color(0xFFFF7A59),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFFFE8DF),
    onSecondaryContainer = Color(0xFFB0431F),
    tertiary = Color(0xFFFFB020),
    error = Color(0xFFC62828),
)

@Composable
fun OrinTheme(content: @Composable () -> Unit) = MaterialTheme(colorScheme = Scheme, content = content)
