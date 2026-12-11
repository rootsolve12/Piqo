package app.orin.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.orin.data.ApiException
import app.orin.data.ChannelRow
import app.orin.data.OrinApi
import app.orin.data.TeamMessageRow
import app.orin.data.TeamTaskRow
import kotlinx.coroutines.launch

private fun teamErr(e: Throwable) = (e as? ApiException)?.message ?: "Something went wrong. Try again."
private val TASK_STATES = listOf("todo" to "To do", "in_progress" to "In progress", "review" to "Review", "done" to "Done")

/** A team's shared space: its task board and the #general chat. Everything is checked server-side by RLS. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TeamSpaceScreen(api: OrinApi, teamId: String, title: String, onBack: () -> Unit) {
    var tasks by remember { mutableStateOf<List<TeamTaskRow>?>(null) }
    var channel by remember { mutableStateOf<ChannelRow?>(null) }
    var messages by remember { mutableStateOf<List<TeamMessageRow>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }
    var version by remember { mutableIntStateOf(0) }
    var newTask by remember { mutableStateOf("") }
    var draft by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    LaunchedEffect(version) {
        try {
            tasks = api.teamTasks(teamId)
            val ch = channel ?: api.generalChannel(teamId)
            channel = ch
            messages = if (ch != null) api.teamMessages(ch.id) else emptyList()
            error = null
        } catch (e: Exception) { error = teamErr(e) }
    }

    Scaffold(topBar = { TopAppBar(title = { Text(title, maxLines = 1) }, navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") } }) }) { pad ->
        LazyColumn(Modifier.padding(pad), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            error?.let { item { Text(it, color = MaterialTheme.colorScheme.error) } }
            item { Text("Tasks", style = MaterialTheme.typography.titleMedium) }
            val list = tasks
            if (list == null) item { Text("Loading…", style = MaterialTheme.typography.bodySmall) }
            else if (list.isEmpty()) item { Text("No tasks yet.", style = MaterialTheme.typography.bodySmall) }
            else items(list, key = { "t" + it.id }) { t ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp)) {
                        Text(t.title, style = MaterialTheme.typography.bodyLarge)
                        Row(Modifier.padding(top = 6.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            TASK_STATES.forEach { (value, name) ->
                                FilterChip(
                                    selected = t.status == value,
                                    onClick = { scope.launch { try { api.setTeamTaskStatus(t.id, value); version++ } catch (e: Exception) { error = teamErr(e) } } },
                                    label = { Text(name, maxLines = 1) },
                                )
                            }
                        }
                    }
                }
            }
            item { Column {
                OutlinedTextField(value = newTask, onValueChange = { newTask = it }, label = { Text("New task") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                OutlinedButton(
                    enabled = newTask.isNotBlank(),
                    onClick = { scope.launch { try { api.addTeamTask(teamId, newTask); newTask = ""; version++ } catch (e: Exception) { error = teamErr(e) } } },
                    modifier = Modifier.padding(top = 6.dp),
                ) { Text("Add task") }
            } }
            item { Text("Chat · general", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 12.dp)) }
            if (messages.isEmpty()) item { Text("No messages yet.", style = MaterialTheme.typography.bodySmall) }
            items(messages, key = { "m" + it.id }) { m ->
                Column {
                    Text(m.profiles?.fullName?.ifBlank { null } ?: "Teammate", style = MaterialTheme.typography.labelMedium)
                    Text(m.body, style = MaterialTheme.typography.bodyMedium)
                }
            }
            item { Column {
                OutlinedTextField(value = draft, onValueChange = { draft = it }, label = { Text("Message your team") }, minLines = 2, modifier = Modifier.fillMaxWidth())
                Button(
                    enabled = draft.isNotBlank() && channel != null,
                    onClick = { scope.launch { try { api.sendTeamMessage(teamId, channel!!.id, draft); draft = ""; version++ } catch (e: Exception) { error = teamErr(e) } } },
                    modifier = Modifier.padding(top = 6.dp),
                ) { Text("Send") }
            } }
        }
    }
}
