package app.orin.ui

import android.app.Activity
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.runtime.DisposableEffect
import androidx.compose.ui.platform.LocalContext
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.TextButton
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.ui.unit.sp
import app.orin.data.formatClock
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import app.orin.data.ApiException
import app.orin.data.OrinApi
import app.orin.data.QuizPayload
import kotlinx.coroutines.launch

/** Answers are graded on the server; the correct options never reach this device. One question at a time, with a clock. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun QuizScreen(api: OrinApi, roundId: String, title: String, onBack: () -> Unit) {
    var payload by remember { mutableStateOf<QuizPayload?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    var index by remember { mutableIntStateOf(0) }
    var confirm by remember { mutableStateOf(false) }
    var secondsLeft by remember { mutableStateOf<Long?>(null) }
    val chosen = remember { mutableStateMapOf<String, Int>() }
    val flagged = remember { mutableStateListOf<String>() }
    var entered by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val activity = LocalContext.current as? Activity
    val lifecycleOwner = LocalLifecycleOwner.current
    fun msg(e: Exception) = (e as? ApiException)?.message ?: "Something went wrong. Try again."

    LaunchedEffect(roundId) {
        try {
            val p = api.quizStart(roundId)
            chosen.putAll(p.attempt.answers)
            payload = p
        } catch (e: Exception) { error = msg(e) }
    }
    // The clock counts down to the attempt's deadline, one tick a second.
    LaunchedEffect(payload?.attempt?.deadline, payload?.attempt?.submittedAt) {
        val end = payload?.attempt?.deadline?.let { runCatching { java.time.OffsetDateTime.parse(it) }.getOrNull() } ?: return@LaunchedEffect
        if (payload?.attempt?.submittedAt != null) return@LaunchedEffect
        while (true) {
            val left = java.time.Duration.between(java.time.OffsetDateTime.now(), end).seconds
            secondsLeft = left
            if (left <= 0) break
            kotlinx.coroutines.delay(1000)
        }
    }
    fun submit(p: QuizPayload) {
        busy = true; error = null
        scope.launch { try { payload = api.quizSubmit(p.attempt.id) } catch (e: Exception) { error = msg(e) }; busy = false }
    }

    val locked = entered && payload?.attempt?.submittedAt == null
    // Full screen while the quiz runs: no system bars, and Back does nothing until it is submitted.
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
    // Leaving the app counts as leaving the quiz; the server decides whether that ends it.
    DisposableEffect(lifecycleOwner, locked, payload?.attempt?.id) {
        val observer = LifecycleEventObserver { _, event ->
            val id = payload?.attempt?.id
            if (event == Lifecycle.Event.ON_STOP && locked && id != null) {
                scope.launch { try { payload = api.quizViolation(id) } catch (_: Exception) { } }
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    Scaffold(topBar = { TopAppBar(title = { Text(title, maxLines = 1) }, navigationIcon = { IconButton(enabled = !locked, onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") } }) }) { pad ->
        val p = payload
        Column(Modifier.padding(pad).fillMaxSize().padding(horizontal = 20.dp)) {
            if (p == null) {
                if (error != null) Text(error!!, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 16.dp)) else SkeletonList(2, 120.dp)
            } else if (p.attempt.submittedAt != null) {
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(top = 24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(if (p.attempt.endedReason != null) "Quiz ended" else "Quiz submitted", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    when (p.attempt.endedReason) {
                        "left_fullscreen" -> Text("You left the quiz more times than it allows, so it was ended and submitted as it stood. It cannot be opened again.", color = MaterialTheme.colorScheme.error)
                        "reopened" -> Text("You came back to a quiz you had already started, so it was ended and submitted as it stood. It cannot be opened again.", color = MaterialTheme.colorScheme.error)
                    }
                    if (p.attempt.score != null && p.attempt.maxScore != null) {
                        Text("Your score: ${"%.1f".format(p.attempt.score)} of ${"%.1f".format(p.attempt.maxScore)}", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                    }
                }
            } else if (!entered) {
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(top = 24.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Ready to start?", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text("The quiz runs full screen and stays that way until you submit. Back is switched off.")
                    Text(if (p.attempt.deadline == null) "There is no time limit." else "Your timer is already running and cannot be paused.")
                    Text(
                        if (p.attempt.maxExits == 0) "If you leave the app, or close and reopen this quiz, it ends at once and cannot be opened again."
                        else "You may leave the app ${p.attempt.maxExits} ${if (p.attempt.maxExits == 1) "time" else "times"} (used ${p.attempt.exits}). One more ends the quiz for good.",
                        color = MaterialTheme.colorScheme.error,
                    )
                    Button(
                        enabled = !busy,
                        onClick = {
                            busy = true
                            scope.launch {
                                try { payload = api.quizEnter(p.attempt.id); entered = true } catch (e: Exception) { error = msg(e) }
                                busy = false
                            }
                        },
                        modifier = Modifier.fillMaxWidth(),
                    ) { Text(if (p.attempt.answers.isNotEmpty()) "Resume quiz" else "Start quiz") }
                    error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                }
            } else {
                val questions = p.questions.sortedBy { it.position }
                if (questions.isEmpty()) {
                    Text("This quiz has no questions yet.", modifier = Modifier.padding(top = 16.dp))
                    return@Column
                }
                val i = index.coerceIn(0, questions.lastIndex)
                val q = questions[i]
                val last = i == questions.lastIndex
                Row(Modifier.fillMaxWidth().padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("Question ${i + 1} of ${questions.size}", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
                    secondsLeft?.let { left ->
                        val low = left < 300
                        Text(
                            if (left <= 0) "Time is up" else formatClock(left), style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold,
                            color = if (low) DangerFg else MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.background(if (low) DangerBg else NeutralBg, RoundedCornerShape(50)).padding(horizontal = 12.dp, vertical = 4.dp),
                        )
                    }
                }
                LinearProgressIndicator(progress = { (i + 1) / questions.size.toFloat() }, Modifier.fillMaxWidth().padding(top = 10.dp))
                Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(top = 20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(q.prompt, fontSize = 22.sp, lineHeight = 28.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(6.dp))
                    q.options.forEachIndexed { idx, option ->
                        val on = chosen[q.id] == idx
                        Row(
                            Modifier.fillMaxWidth()
                                .background(if (on) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface, RoundedCornerShape(14.dp))
                                .border(if (on) 2.dp else 1.dp, if (on) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline, RoundedCornerShape(14.dp))
                                .selectable(selected = on, role = Role.RadioButton, onClick = {
                                    chosen[q.id] = idx
                                    scope.launch { try { api.quizSave(p.attempt.id, q.id, idx) } catch (e: Exception) { error = msg(e) } }
                                })
                                .padding(horizontal = 14.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            RadioButton(selected = on, onClick = null)
                            Text(option, modifier = Modifier.padding(start = 12.dp, top = 6.dp, bottom = 6.dp), style = MaterialTheme.typography.bodyLarge)
                        }
                    }
                    val isFlagged = q.id in flagged
                    PillOutlined(if (isFlagged) "Flagged for review" else "Flag for review", { if (isFlagged) flagged.remove(q.id) else flagged.add(q.id) }, leading = { Icon(Icons.Default.Flag, null, Modifier.size(18.dp)) })
                    Text("Your answers save as you go.", style = MaterialTheme.typography.bodySmall, color = mutedColor(), textAlign = androidx.compose.ui.text.style.TextAlign.Center, modifier = Modifier.fillMaxWidth())
                    error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                }
                Row(Modifier.fillMaxWidth().padding(vertical = 14.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    PillOutlined("Previous", { index = (i - 1).coerceAtLeast(0) }, enabled = i > 0, modifier = Modifier.weight(1f))
                    PillButton(if (last) "Submit quiz" else "Next", { if (last) confirm = true else index = i + 1 }, busy = busy, modifier = Modifier.weight(1f))
                }
                if (confirm) {
                    val unanswered = questions.count { chosen[it.id] == null }
                    AlertDialog(
                        onDismissRequest = { confirm = false },
                        title = { Text("Submit your quiz?") },
                        text = {
                            Text(
                                buildList {
                                    if (unanswered > 0) add("$unanswered of ${questions.size} questions have no answer.")
                                    if (flagged.isNotEmpty()) add("${flagged.size} flagged for review.")
                                    add("You cannot change your answers after submitting.")
                                }.joinToString(" "),
                            )
                        },
                        confirmButton = { TextButton(onClick = { confirm = false; submit(p) }) { Text("Submit") } },
                        dismissButton = { TextButton(onClick = { confirm = false }) { Text("Keep going") } },
                    )
                }
            }
        }
    }
}
