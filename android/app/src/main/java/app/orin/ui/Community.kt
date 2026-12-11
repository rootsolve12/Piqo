package app.orin.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import app.orin.data.CircleRow
import app.orin.data.CirclePostRow
import app.orin.data.OpportunityRow
import app.orin.data.OrinApi
import kotlinx.coroutines.launch

private fun err(e: Throwable) = (e as? ApiException)?.message ?: "Something went wrong. Try again."
private fun nice(s: String) = s.replace('_', ' ').replaceFirstChar { it.uppercase() }

@Composable
fun CommunityTab(api: OrinApi) {
    var section by remember { mutableIntStateOf(0) }
    Row(Modifier.padding(start = 16.dp, end = 16.dp, top = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        FilterChip(selected = section == 0, onClick = { section = 0 }, label = { Text("Circles") })
        FilterChip(selected = section == 1, onClick = { section = 1 }, label = { Text("Careers") })
    }
    if (section == 0) CirclesSection(api) else CareersSection(api)
}

@Composable
private fun CirclesSection(api: OrinApi) {
    var circles by remember { mutableStateOf<List<CircleRow>?>(null) }
    var mine by remember { mutableStateOf<Set<String>>(emptySet()) }
    var open by remember { mutableStateOf<CircleRow?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var version by remember { mutableIntStateOf(0) }
    LaunchedEffect(version) { try { circles = api.circles(); mine = api.myCircleIds() } catch (e: Exception) { error = err(e) } }

    val current = open
    if (current != null) {
        CircleDetail(api, current, joined = current.id in mine, onBack = { open = null }, onJoined = { version++ })
        return
    }
    val list = circles
    when {
        error != null -> Text(error!!, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(16.dp))
        list == null -> Text("Loading…", modifier = Modifier.padding(16.dp))
        list.isEmpty() -> Text("No circles yet. Start one on the web.", modifier = Modifier.padding(16.dp))
        else -> LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(list, key = { it.id }) { c ->
                Card(Modifier.fillMaxWidth().clickable { open = c }) {
                    Column(Modifier.padding(16.dp)) {
                        Text(c.name, style = MaterialTheme.typography.titleMedium)
                        c.description?.let { Text(it, style = MaterialTheme.typography.bodySmall, maxLines = 2) }
                        Text(if (c.id in mine) "Joined" else "Tap to view", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 6.dp))
                    }
                }
            }
        }
    }
}

@Composable
private fun CircleDetail(api: OrinApi, circle: CircleRow, joined: Boolean, onBack: () -> Unit, onJoined: () -> Unit) {
    var posts by remember { mutableStateOf<List<CirclePostRow>?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var title by remember { mutableStateOf("") }
    var body by remember { mutableStateOf("") }
    var version by remember { mutableIntStateOf(0) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(version) { try { posts = api.circlePosts(circle.id) } catch (e: Exception) { error = err(e) } }
    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            TextButton(onClick = onBack) { Text("← All circles") }
            Text(circle.name, style = MaterialTheme.typography.headlineSmall)
            circle.description?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
        }
        error?.let { e -> item { Text(e, color = MaterialTheme.colorScheme.error) } }
        if (!joined) {
            item {
                Button(onClick = { scope.launch { try { api.joinCircle(circle.id); onJoined() } catch (e: Exception) { error = err(e) } } }) { Text("Join circle") }
            }
        } else {
            item {
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Start a discussion") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = body, onValueChange = { body = it }, label = { Text("What’s on your mind?") }, minLines = 2, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
                OutlinedButton(
                    enabled = title.isNotBlank() && body.isNotBlank(),
                    onClick = { scope.launch { try { api.createPost(circle.id, title, body); title = ""; body = ""; version++ } catch (e: Exception) { error = err(e) } } },
                    modifier = Modifier.padding(top = 8.dp),
                ) { Text("Post") }
            }
        }
        val list = posts
        if (list == null) item { Text("Loading…") }
        else if (list.isEmpty()) item { Text("No posts yet.") }
        else items(list, key = { it.id }) { p ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(14.dp)) {
                    Text("${nice(p.kind)} · ${p.title}", style = MaterialTheme.typography.titleSmall)
                    Text(p.body, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 4.dp))
                }
            }
        }
    }
}

@Composable
private fun CareersSection(api: OrinApi) {
    var roles by remember { mutableStateOf<List<OpportunityRow>?>(null) }
    var applied by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var error by remember { mutableStateOf<String?>(null) }
    var version by remember { mutableIntStateOf(0) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(version) { try { roles = api.opportunities(); applied = api.myApplications() } catch (e: Exception) { error = err(e) } }
    val list = roles
    when {
        error != null -> Text(error!!, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(16.dp))
        list == null -> Text("Loading…", modifier = Modifier.padding(16.dp))
        list.isEmpty() -> Text("No open roles right now.", modifier = Modifier.padding(16.dp))
        else -> LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(list, key = { it.id }) { r ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp)) {
                        Text(r.title, style = MaterialTheme.typography.titleMedium)
                        Text("${r.company} · ${nice(r.kind)}", style = MaterialTheme.typography.bodyMedium)
                        Text(listOfNotNull(r.location, r.duration, r.compensation).joinToString(" · "), style = MaterialTheme.typography.bodySmall)
                        val status = applied[r.id]
                        if (status != null) {
                            Text("Application: ${nice(status)}", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 8.dp))
                        } else {
                            Button(onClick = { scope.launch { try { api.apply(r.id); version++ } catch (e: Exception) { error = err(e) } } }, modifier = Modifier.padding(top = 8.dp)) { Text("Apply") }
                        }
                    }
                }
            }
        }
    }
}
