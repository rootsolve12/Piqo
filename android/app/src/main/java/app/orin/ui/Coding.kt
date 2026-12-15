package app.orin.ui

import android.app.Activity
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import app.orin.data.ApiException
import app.orin.data.CodingPayload
import app.orin.data.OrinApi
import app.orin.data.formatClock
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private val LANGUAGE_NAME = mapOf("python" to "Python", "javascript" to "JavaScript", "java" to "Java", "cpp" to "C++", "c" to "C")

private data class Work(val language: String, val code: String)

/** A timed, locked-down coding round. Code is saved as you type; the organizers mark it afterwards on a code runner. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CodingScreen(api: OrinApi, roundId: String, title: String, onBack: () -> Unit) {
    var payload by remember { mutableStateOf<CodingPayload?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    var entered by remember { mutableStateOf(false) }
    var index by remember { mutableIntStateOf(0) }
    var confirm by remember { mutableStateOf(false) }
    var secondsLeft by remember { mutableStateOf<Long?>(null) }
    val work = remember { mutableStateMapOf<String, Work>() }
    val scope = rememberCoroutineScope()
    val activity = LocalContext.current as? Activity
    val lifecycleOwner = LocalLifecycleOwner.current
    fun msg(e: Exception) = (e as? ApiException)?.message ?: "Something went wrong. Try again."

    LaunchedEffect(roundId) {
        try {
            val p = api.codingStart(roundId)
            p.problems.forEach { pr ->
                val saved = p.submissions.firstOrNull { it.problemId == pr.id }
                val lang = saved?.language ?: p.attempt.languages.firstOrNull() ?: "python"
                work[pr.id] = Work(lang, saved?.code ?: pr.starterCode[lang].orEmpty())
            }
            payload = p
        } catch (e: Exception) { error = msg(e) }
    }
    LaunchedEffect(payload?.attempt?.deadline, payload?.attempt?.submittedAt) {
        val end = payload?.attempt?.deadline?.let { runCatching { java.time.OffsetDateTime.parse(it) }.getOrNull() } ?: return@LaunchedEffect
        if (payload?.attempt?.submittedAt != null) return@LaunchedEffect
        while (true) {
            val left = java.time.Duration.between(java.time.OffsetDateTime.now(), end).seconds
            secondsLeft = left
            if (left <= 0) {
                payload?.attempt?.id?.let { id -> runCatching { payload = api.codingSubmit(id) } }
                break
            }
            delay(1000)
        }
    }
    // Save the open problem a moment after the last keystroke.
    val current = payload?.problems?.sortedBy { it.position }?.getOrNull(index)
    val currentWork = current?.let { work[it.id] }
    LaunchedEffect(current?.id, currentWork?.code, currentWork?.language) {
        val p = payload ?: return@LaunchedEffect
        val c = current ?: return@LaunchedEffect
        val w = currentWork ?: return@LaunchedEffect
        if (!entered || p.attempt.submittedAt != null) return@LaunchedEffect
        delay(700)
        try { api.codingSave(p.attempt.id, c.id, w.language, w.code) } catch (e: Exception) { error = msg(e) }
    }

    val locked = entered && payload?.attempt?.submittedAt == null
    DisposableEffect(locked) {
        val window = activity?.window
        val controller = window?.let { WindowCompat.getInsetsController(it, it.decorView) }
        if (locked && controller != null) {
            controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            controller.hide(WindowInsetsCompat.Type.systemBars())
        }
        onDispose { controller?.show(WindowInsetsCompat.Type.systemBars()) }
    }
    BackHandler(enabled = locked) { }
    DisposableEffect(lifecycleOwner, locked, payload?.attempt?.id) {
        val observer = LifecycleEventObserver { _, event ->
            val id = payload?.attempt?.id
            if (event == Lifecycle.Event.ON_STOP && locked && id != null) {
                scope.launch { try { payload = api.codingViolation(id) } catch (_: Exception) { } }
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    Scaffold(topBar = { TopAppBar(title = { Text(title, maxLines = 1) }, navigationIcon = { IconButton(enabled = !locked, onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") } }) }) { pad ->
        val p = payload
        Column(Modifier.padding(pad).fillMaxSize().padding(horizontal = 16.dp)) {
            if (p == null) {
                if (error != null) Text(error!!, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 16.dp)) else SkeletonList(2, 120.dp)
            } else if (p.attempt.submittedAt != null) {
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(top = 24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(if (p.attempt.endedReason != null) "Round ended" else "Code submitted", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    if (p.attempt.endedReason != null) Text("You left the round more times than it allows, so your saved code was submitted and it cannot be opened again.", color = MaterialTheme.colorScheme.error)
                    Text("The organizers mark your code after the round. Your score appears with the round results.")
                }
            } else if (!entered) {
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(top = 24.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Ready to start?", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text("The round runs full screen and stays that way until you submit. Back is switched off, and your code is saved as you type.")
                    Text(if (p.attempt.deadline == null) "There is no time limit." else "Your timer is already running and cannot be paused.")
                    Text(
                        if (p.attempt.maxExits == 0) "If you leave the app, or close and reopen this round, it ends at once and cannot be opened again."
                        else "You may leave the app ${p.attempt.maxExits} ${if (p.attempt.maxExits == 1) "time" else "times"} (used ${p.attempt.exits}). One more ends the round for good.",
                        color = MaterialTheme.colorScheme.error,
                    )
                    Button(
                        enabled = !busy,
                        onClick = {
                            busy = true
                            scope.launch {
                                try { payload = api.codingEnter(p.attempt.id); entered = true } catch (e: Exception) { error = msg(e) }
                                busy = false
                            }
                        },
                        modifier = Modifier.fillMaxWidth(),
                    ) { Text("Start coding round") }
                    error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                }
            } else {
                val problems = p.problems.sortedBy { it.position }
                if (problems.isEmpty()) { Text("This round has no problems yet.", modifier = Modifier.padding(top = 16.dp)); return@Column }
                val i = index.coerceIn(0, problems.lastIndex)
                val problem = problems[i]
                val w = work[problem.id] ?: Work(p.attempt.languages.first(), "")
                Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(top = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                        Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            problems.forEachIndexed { n, pr -> FilterChip(selected = n == i, onClick = { index = n }, label = { Text("${n + 1}") }) }
                        }
                        secondsLeft?.let { left ->
                            Text(
                                if (left <= 0) "Time is up" else formatClock(left), style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold,
                                color = if (left < 300) DangerFg else MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.background(if (left < 300) DangerBg else NeutralBg, RoundedCornerShape(50)).padding(horizontal = 12.dp, vertical = 4.dp),
                            )
                        }
                    }
                    Text("${problem.title} · ${problem.marks} marks", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    Text(problem.statement, style = MaterialTheme.typography.bodyMedium)
                    problem.samples.forEachIndexed { n, s ->
                        OrinCard(Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text("Sample ${n + 1}", style = MaterialTheme.typography.labelLarge, color = mutedColor())
                                Text("Input: ${s.input.ifBlank { "(none)" }}", fontFamily = FontFamily.Monospace, fontSize = 12.sp)
                                Text("Output: ${s.expected}", fontFamily = FontFamily.Monospace, fontSize = 12.sp)
                            }
                        }
                    }
                    Text("Read from standard input and print to standard output. Other tests are hidden.", style = MaterialTheme.typography.bodySmall, color = mutedColor())
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        p.attempt.languages.forEach { l ->
                            FilterChip(selected = w.language == l, onClick = { work[problem.id] = Work(l, w.code.ifBlank { problem.starterCode[l].orEmpty() }) }, label = { Text(LANGUAGE_NAME[l] ?: l) })
                        }
                    }
                    OutlinedTextField(
                        value = w.code, onValueChange = { work[problem.id] = Work(w.language, it) },
                        label = { Text("Your code") }, minLines = 12, modifier = Modifier.fillMaxWidth(),
                        textStyle = TextStyle(fontFamily = FontFamily.Monospace, fontSize = 13.sp),
                        keyboardOptions = KeyboardOptions.Default,
                    )
                    error?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                }
                Button(onClick = { confirm = true }, enabled = !busy, modifier = Modifier.fillMaxWidth().padding(vertical = 10.dp)) { Text(if (busy) "Submitting…" else "Submit round") }
            }
        }
    }
    if (confirm) AlertDialog(
        onDismissRequest = { confirm = false },
        title = { Text("Submit all your code?") },
        text = { Text("You cannot change it afterwards.") },
        confirmButton = {
            TextButton(onClick = {
                confirm = false; busy = true; error = null
                val id = payload?.attempt?.id
                scope.launch {
                    try {
                        val c = payload?.problems?.sortedBy { it.position }?.getOrNull(index)
                        val w = c?.let { work[it.id] }
                        if (id != null && c != null && w != null) api.codingSave(id, c.id, w.language, w.code)
                        if (id != null) payload = api.codingSubmit(id)
                    } catch (e: Exception) { error = msg(e) }
                    busy = false
                }
            }) { Text("Submit") }
        },
        dismissButton = { TextButton(onClick = { confirm = false }) { Text("Keep working") } },
    )
}
