package app.orin.ui

import android.graphics.Bitmap
import android.graphics.Color as AColor
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material.icons.filled.ConfirmationNumber
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import app.orin.data.AccountRow
import app.orin.data.ApiException
import app.orin.data.PlatformStatus
import androidx.activity.compose.rememberLauncherForActivityResult
import app.orin.data.AnnouncementRow
import app.orin.data.AppNotification
import app.orin.data.CheckInResult
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import app.orin.data.CertificateRow
import app.orin.data.PassportSkill
import app.orin.data.EventSummary
import app.orin.data.RoundSummary
import app.orin.data.SubmissionRow
import app.orin.data.MyRegistration
import app.orin.data.OrinApi
import com.google.zxing.BarcodeFormat
import com.google.zxing.qrcode.QRCodeWriter
import kotlinx.coroutines.launch
import java.time.OffsetDateTime
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale

private fun friendly(e: Throwable) = (e as? ApiException)?.message ?: "Something went wrong. Try again."

internal fun whenText(iso: String?): String = iso?.let {
    runCatching {
        OffsetDateTime.parse(it).atZoneSameInstant(java.time.ZoneId.systemDefault())
            .format(DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT).withLocale(Locale.getDefault()))
    }.getOrDefault(it)
} ?: "Date to be announced"

private fun label(s: String) = s.replace('_', ' ').replaceFirstChar { it.uppercase() }

@Composable
fun SignInScreen(api: OrinApi, onDone: () -> Unit) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var codeSent by remember { mutableStateOf(false) }
    var code by remember { mutableStateOf("") }
    // Forgot password: null = off, then "email", "code", "password".
    var reset by remember { mutableStateOf<String?>(null) }
    var newPassword by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    Column(
        Modifier.fillMaxSize().padding(24.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.Center,
    ) {
        Text("orin", style = MaterialTheme.typography.displaySmall, color = MaterialTheme.colorScheme.primary)
        Text("Sign in to your events", style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(top = 4.dp, bottom = 24.dp))
        OutlinedTextField(
            value = email, onValueChange = { email = it }, label = { Text("Email") }, singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email), modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            value = password, onValueChange = { password = it }, label = { Text("Password") }, singleLine = true,
            visualTransformation = PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
            modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
        )
        if (codeSent) {
            OutlinedTextField(
                value = code, onValueChange = { code = it.filter { c -> c.isDigit() }.take(8) }, label = { Text("Code from your email") }, singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword), modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
            )
        }
        error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 8.dp)) }
        if (reset != null) {
            when (reset) {
                "email" -> Button(
                    enabled = !busy && email.isNotBlank(),
                    onClick = {
                        busy = true; error = null
                        scope.launch {
                            try { api.requestPasswordCode(email); reset = "code" } catch (e: Exception) { error = friendly(e) }
                            busy = false
                        }
                    },
                    modifier = Modifier.fillMaxWidth().padding(top = 20.dp),
                ) { Text(if (busy) "Sending…" else "Email me a reset code") }
                "code" -> {
                    OutlinedTextField(
                        value = code, onValueChange = { code = it.filter { c -> c.isDigit() }.take(8) }, label = { Text("Code from your email") }, singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword), modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
                    )
                    Button(
                        enabled = !busy && code.length >= 6,
                        onClick = {
                            busy = true; error = null
                            scope.launch {
                                try { api.verifyPasswordCode(email, code); reset = "password" } catch (e: Exception) { error = friendly(e) }
                                busy = false
                            }
                        },
                        modifier = Modifier.fillMaxWidth().padding(top = 20.dp),
                    ) { Text(if (busy) "Checking…" else "Verify code") }
                }
                else -> {
                    OutlinedTextField(
                        value = newPassword, onValueChange = { newPassword = it }, label = { Text("New password (8+ characters)") }, singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password), modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
                    )
                    Button(
                        enabled = !busy && newPassword.length >= 8,
                        onClick = {
                            busy = true; error = null
                            scope.launch {
                                try { api.setNewPassword(newPassword); onDone() } catch (e: Exception) { error = friendly(e) }
                                busy = false
                            }
                        },
                        modifier = Modifier.fillMaxWidth().padding(top = 20.dp),
                    ) { Text(if (busy) "Saving…" else "Save password") }
                }
            }
            if (reset != "password") TextButton(onClick = { reset = null; code = ""; error = null }) { Text("Back to sign in") }
            return@Column
        }
        if (codeSent) {
            Button(
                enabled = !busy && code.length >= 6,
                onClick = {
                    busy = true; error = null
                    scope.launch {
                        try { api.signInWithCode(email, code); onDone() } catch (e: Exception) { error = friendly(e) }
                        busy = false
                    }
                },
                modifier = Modifier.fillMaxWidth().padding(top = 20.dp),
            ) { Text(if (busy) "Checking…" else "Verify code") }
            TextButton(onClick = { codeSent = false; code = ""; error = null }) { Text("Use my password instead") }
            return@Column
        }
        Button(
            enabled = !busy && email.isNotBlank() && password.isNotEmpty(),
            onClick = {
                busy = true; error = null
                scope.launch {
                    try { api.signIn(email, password); onDone() } catch (e: Exception) { error = friendly(e) }
                    busy = false
                }
            },
            modifier = Modifier.fillMaxWidth().padding(top = 20.dp),
        ) { Text(if (busy) "Signing in…" else "Sign in") }
        TextButton(
            enabled = !busy && email.isNotBlank(),
            onClick = {
                busy = true; error = null
                scope.launch {
                    try { api.requestSignInCode(email); codeSent = true } catch (e: Exception) { error = friendly(e) }
                    busy = false
                }
            },
        ) { Text("Email me a code instead") }
        TextButton(onClick = { reset = "email"; error = null }) { Text("Forgot password?") }
        Text(
            "New to Orin? Create your account on the web first, then sign in here.",
            style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 16.dp),
        )
    }
}

private data class Dest(val id: Int, val label: String, val icon: ImageVector)

@Composable
fun HomeScreen(api: OrinApi, onEvent: (String) -> Unit, onTicket: (String, String) -> Unit, onWorkspace: (String, String, String) -> Unit, onTeam: (String, String) -> Unit, onJudge: (String, String) -> Unit, onSignOut: () -> Unit) {
    var tab by remember { mutableIntStateOf(0) }
    var organizer by remember { mutableStateOf(false) }
    var judge by remember { mutableStateOf(false) }
    var collegeAdmin by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf(PlatformStatus()) }
    var account by remember { mutableStateOf<AccountRow?>(null) }
    LaunchedEffect(Unit) {
        status = runCatching { api.platformStatus() }.getOrDefault(PlatformStatus())
        account = runCatching { api.account() }.getOrNull()
        organizer = runCatching { api.isOrganizer() }.getOrDefault(false)
        collegeAdmin = runCatching { api.isCollegeAdmin() }.getOrDefault(false)
        judge = runCatching { api.judging().isNotEmpty() }.getOrDefault(false)
    }
    // Tab ids are stable; the list is what the signed-in role can use.
    val dests = buildList {
        add(Dest(0, "Explore", Icons.Default.Explore))
        add(Dest(1, "My events", Icons.Default.ConfirmationNumber))
        add(Dest(2, "Alerts", Icons.Default.Notifications))
        add(Dest(3, "Wallet", Icons.Default.WorkspacePremium))
        add(Dest(7, "Community", Icons.Default.Groups))
        if (organizer) add(Dest(4, "Scan", Icons.Default.QrCodeScanner))
        if (judge) add(Dest(5, "Judge", Icons.Default.Gavel))
        if (collegeAdmin) add(Dest(6, "Approve", Icons.Default.VerifiedUser))
    }
    var moreOpen by remember { mutableStateOf(false) }
    val suspendedReason = account?.takeIf { it.suspendedAt != null }
    if (suspendedReason != null) {
        Blocked("Your account is suspended", "You can’t use Orin right now." + (suspendedReason.suspendedReason?.let { " Reason given: $it" } ?: "") + " If you think this is a mistake, contact your college admin.", onSignOut)
        return
    }
    if (status.maintenance && account?.role != "super_admin") {
        Blocked("Orin is down for maintenance", status.message?.takeIf { it.isNotBlank() } ?: "We’ll be back shortly. Your work is saved.", onSignOut)
        return
    }
    Scaffold(
        bottomBar = {
            NavigationBar {
                val overflow = dests.size > 5
                val shown = if (overflow) dests.take(4) else dests
                shown.forEach { d ->
                    NavigationBarItem(selected = tab == d.id, onClick = { tab = d.id }, icon = { Icon(d.icon, null) }, label = { Text(d.label) })
                }
                if (overflow) {
                    val rest = dests.drop(4)
                    NavigationBarItem(
                        selected = rest.any { it.id == tab },
                        onClick = { moreOpen = true },
                        icon = { Icon(Icons.Default.MoreHoriz, null) },
                        label = { Text("More") },
                    )
                    DropdownMenu(expanded = moreOpen, onDismissRequest = { moreOpen = false }) {
                        rest.forEach { d ->
                            DropdownMenuItem(text = { Text(d.label) }, leadingIcon = { Icon(d.icon, null) }, onClick = { tab = d.id; moreOpen = false })
                        }
                    }
                }
            }
        },
    ) { pad ->
        Column(Modifier.padding(pad).fillMaxSize()) {
            when (tab) {
                0 -> ExploreTab(api, onEvent)
                1 -> MyEventsTab(api, onEvent, onTicket, onWorkspace, onTeam, onSignOut)
                2 -> AlertsTab(api)
                3 -> WalletTab(api)
                4 -> ScanTab(api)
                5 -> JudgeTab(api, onJudge)
                6 -> ApprovalsTab(api)
                else -> CommunityTab(api, status.flags.circles, status.flags.careers)
            }
        }
    }
}

@Composable
private fun Blocked(title: String, body: String, onSignOut: () -> Unit) = Column(
    Modifier.fillMaxSize().padding(24.dp),
    verticalArrangement = Arrangement.Center,
    horizontalAlignment = Alignment.CenterHorizontally,
) {
    Text(title, style = MaterialTheme.typography.headlineSmall)
    Text(body, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(top = 8.dp, bottom = 16.dp))
    androidx.compose.material3.OutlinedButton(onClick = onSignOut) { Text("Sign out") }
}

@Composable
private fun Loading() = Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) { CircularProgressIndicator() }

@Composable
private fun Message(text: String) = Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
    Text(text, style = MaterialTheme.typography.bodyLarge)
}

@Composable
private fun ExploreTab(api: OrinApi, onEvent: (String) -> Unit) {
    var search by remember { mutableStateOf("") }
    var events by remember { mutableStateOf<List<EventSummary>?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(search) {
        error = null
        try { events = api.events(search) } catch (e: Exception) { error = friendly(e) }
    }
    OutlinedTextField(
        value = search, onValueChange = { search = it }, singleLine = true, placeholder = { Text("Search events") },
        modifier = Modifier.fillMaxWidth().padding(16.dp),
    )
    val list = events
    when {
        error != null -> Message(error!!)
        list == null -> Loading()
        list.isEmpty() -> Message("No events match yet.")
        else -> LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 16.dp, vertical = 4.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(list, key = { it.id }) { e ->
                Card(
                    modifier = Modifier.fillMaxWidth().clickable { onEvent(e.id) },
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                ) {
                    Column(Modifier.padding(16.dp)) {
                        Text(e.title, style = MaterialTheme.typography.titleMedium)
                        Text(whenText(e.startsAt), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 4.dp))
                        e.summary?.let { Text(it, style = MaterialTheme.typography.bodyMedium, maxLines = 2, modifier = Modifier.padding(top = 4.dp)) }
                        Text(listOfNotNull(e.category, label(e.mode), e.venue).joinToString(" · "), style = MaterialTheme.typography.labelMedium, modifier = Modifier.padding(top = 8.dp))
                    }
                }
            }
        }
    }
}

@Composable
private fun MyEventsTab(api: OrinApi, onEvent: (String) -> Unit, onTicket: (String, String) -> Unit, onWorkspace: (String, String, String) -> Unit, onTeam: (String, String) -> Unit, onSignOut: () -> Unit) {
    var regs by remember { mutableStateOf<List<MyRegistration>?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) { try { regs = api.myRegistrations() } catch (e: Exception) { error = friendly(e) } }
    Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 8.dp, top = 12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
        Column {
            Text("My events", style = MaterialTheme.typography.headlineSmall)
            api.email?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
        }
        TextButton(onClick = onSignOut) { Text("Sign out") }
    }
    val list = regs
    when {
        error != null -> Message(error!!)
        list == null -> Loading()
        list.isEmpty() -> Message("You haven’t registered for anything yet. Find an event in Explore.")
        else -> LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(list, key = { it.id }) { r ->
                Card(Modifier.fillMaxWidth().clickable { onEvent(r.eventId) }) {
                    Column(Modifier.padding(16.dp)) {
                        Text(r.events?.title ?: "Event", style = MaterialTheme.typography.titleMedium)
                        Text(whenText(r.events?.startsAt), style = MaterialTheme.typography.bodySmall)
                        Text(
                            if (r.checkedInAt != null) "Checked in" else label(r.status),
                            style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 6.dp),
                        )
                        if (r.status == "approved") {
                            TextButton(onClick = { onWorkspace(r.eventId, r.id, r.events?.title ?: "Event") }) { Text("Open workspace") }
                            r.teamId?.let { tid -> TextButton(onClick = { onTeam(tid, r.events?.title ?: "Team") }) { Text("Team space") } }
                        }
                        if (r.status == "approved" && r.checkedInAt == null) {
                            TextButton(onClick = { onTicket(r.id, r.events?.title ?: "Event") }) { Text("Show check-in QR") }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EventDetailScreen(api: OrinApi, id: String, onBack: () -> Unit) {
    var event by remember { mutableStateOf<EventSummary?>(null) }
    var loaded by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var registered by remember { mutableStateOf(false) }
    var rounds by remember { mutableStateOf<List<RoundSummary>>(emptyList()) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(id) {
        try {
            event = api.event(id)
            rounds = api.rounds(id)
            registered = api.myRegistrations().any { it.eventId == id }
        } catch (e: Exception) { error = friendly(e) }
        loaded = true
    }
    Scaffold(topBar = { TopAppBar(title = { Text("Event") }, navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") } }) }) { pad ->
        val e = event
        Column(Modifier.padding(pad).fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp)) {
            when {
                !loaded -> Loading()
                e == null -> Message(error ?: "This event isn’t available.")
                else -> {
                    Text(e.title, style = MaterialTheme.typography.headlineSmall)
                    Text(whenText(e.startsAt), color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 6.dp))
                    Text(listOfNotNull(e.category, label(e.mode), e.venue).joinToString(" · "), style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(top = 4.dp))
                    (e.about ?: e.summary)?.let { Text(it, modifier = Modifier.padding(top = 16.dp)) }
                    if (rounds.isNotEmpty()) {
                        Text("Rounds", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 20.dp))
                        rounds.forEach { r ->
                            Column(Modifier.padding(top = 8.dp)) {
                                Text("${r.name} · ${label(r.type)}", style = MaterialTheme.typography.titleSmall)
                                Text("Ends ${whenText(r.endsAt)}", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                    error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 12.dp)) }
                    status?.let { Text(it, modifier = Modifier.padding(top = 12.dp)) }
                    when {
                        registered -> Text("You’re registered for this event. Find it under My events.", modifier = Modifier.padding(top = 20.dp), style = MaterialTheme.typography.titleSmall)
                        e.status != "published" -> Text("Registration is closed.", modifier = Modifier.padding(top = 20.dp))
                        e.teamMax > 1 -> TeamRegistration(
                            busy = busy,
                            onNew = { name ->
                                busy = true; error = null
                                scope.launch {
                                    try { api.registerNewTeam(e.id, name); registered = true; status = "Team created. Share your join code from the web workspace." } catch (x: Exception) { error = friendly(x) }
                                    busy = false
                                }
                            },
                            onJoin = { code ->
                                busy = true; error = null
                                scope.launch {
                                    try { api.registerJoinTeam(code); registered = true; status = "You joined the team." } catch (x: Exception) { error = friendly(x) }
                                    busy = false
                                }
                            },
                        )
                        else -> Button(
                            enabled = !busy,
                            onClick = {
                                busy = true; error = null
                                scope.launch {
                                    try { api.registerSolo(e.id); registered = true; status = "You’re registered. Watch for approval." } catch (x: Exception) { error = friendly(x) }
                                    busy = false
                                }
                            },
                            modifier = Modifier.fillMaxWidth().padding(top = 20.dp),
                        ) { Text(if (busy) "Registering…" else "Register") }
                    }
                }
            }
        }
    }
}

private fun qrBitmap(content: String, size: Int = 640): Bitmap {
    val matrix = QRCodeWriter().encode(content, BarcodeFormat.QR_CODE, size, size)
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.RGB_565)
    for (x in 0 until size) for (y in 0 until size) bmp.setPixel(x, y, if (matrix[x, y]) AColor.BLACK else AColor.WHITE)
    return bmp
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TicketScreen(registrationId: String, title: String, onBack: () -> Unit) {
    // Same payload the web Live Arena shows, so organizers can scan either.
    val bitmap = remember(registrationId) { qrBitmap("orin:checkin:$registrationId") }
    Scaffold(topBar = { TopAppBar(title = { Text("Check-in") }, navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") } }) }) { pad ->
        Column(Modifier.padding(pad).fillMaxSize().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            Text(title, style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(bottom = 20.dp))
            Image(bitmap.asImageBitmap(), contentDescription = "Check-in QR code", modifier = Modifier.size(280.dp))
            Text("Show this code to the organizer at the door.", modifier = Modifier.padding(top = 20.dp), style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
private fun TeamRegistration(busy: Boolean, onNew: (String) -> Unit, onJoin: (String) -> Unit) {
    var name by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    Column(Modifier.padding(top = 20.dp)) {
        Text("This is a team event", style = MaterialTheme.typography.titleSmall)
        OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("New team name") }, singleLine = true, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
        Button(enabled = !busy && name.isNotBlank(), onClick = { onNew(name) }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Create team and register") }
        OutlinedTextField(value = code, onValueChange = { code = it }, label = { Text("Or enter a join code") }, singleLine = true, modifier = Modifier.fillMaxWidth().padding(top = 16.dp))
        Button(enabled = !busy && code.isNotBlank(), onClick = { onJoin(code) }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) { Text("Join team") }
    }
}

@Composable
private fun AlertsTab(api: OrinApi) {
    var items by remember { mutableStateOf<List<AppNotification>?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) { try { items = api.notifications() } catch (e: Exception) { error = friendly(e) } }
    Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 8.dp, top = 12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
        Text("Alerts", style = MaterialTheme.typography.headlineSmall)
        TextButton(onClick = {
            scope.launch {
                try { api.markAllRead(); items = api.notifications() } catch (e: Exception) { error = friendly(e) }
            }
        }) { Text("Mark all read") }
    }
    val list = items
    when {
        error != null -> Message(error!!)
        list == null -> Loading()
        list.isEmpty() -> Message("You’re all caught up.")
        else -> LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(list, key = { it.id }) { n ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp)) {
                        Text(n.title, style = if (n.readAt == null) MaterialTheme.typography.titleSmall else MaterialTheme.typography.bodyMedium)
                        n.body?.let { Text(it, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 2.dp)) }
                        Text(whenText(n.createdAt), style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(top = 6.dp))
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WorkspaceScreen(api: OrinApi, eventId: String, registrationId: String, title: String, onQuiz: (String, String) -> Unit, onBack: () -> Unit) {
    var rounds by remember { mutableStateOf<List<RoundSummary>?>(null) }
    var subs by remember { mutableStateOf<List<SubmissionRow>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }
    var version by remember { mutableIntStateOf(0) }
    var news by remember { mutableStateOf<List<AnnouncementRow>>(emptyList()) }
    LaunchedEffect(version) {
        try {
            rounds = api.rounds(eventId)
            subs = api.submissions(registrationId)
            news = api.announcements(eventId)
        } catch (e: Exception) { error = friendly(e) }
    }
    Scaffold(topBar = { TopAppBar(title = { Text(title, maxLines = 1) }, navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") } }) }) { pad ->
        val list = rounds
        when {
            error != null && list == null -> Column(Modifier.padding(pad)) { Message(error!!) }
            list == null -> Column(Modifier.padding(pad)) { Loading() }
            list.isEmpty() -> Column(Modifier.padding(pad)) { Message("The organizer hasn’t set up rounds yet.") }
            else -> LazyColumn(Modifier.padding(pad), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (news.isNotEmpty()) {
                    item { Text("Announcements", style = MaterialTheme.typography.titleMedium) }
                    items(news.take(3), key = { "n" + it.id }) { a ->
                        Card(Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(14.dp)) {
                                Text(a.title, style = MaterialTheme.typography.titleSmall)
                                Text(a.body, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 2.dp))
                            }
                        }
                    }
                    item { Text("Rounds", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 8.dp)) }
                }
                items(list, key = { it.id }) { r ->
                    RoundCard(api, registrationId, r, subs.firstOrNull { it.roundId == r.id }, onQuiz) { version++ }
                }
            }
        }
    }
}

@Composable
private fun RoundCard(api: OrinApi, registrationId: String, round: RoundSummary, existing: SubmissionRow?, onQuiz: (String, String) -> Unit, onSaved: () -> Unit) {
    var text by remember(existing?.id) { mutableStateOf(existing?.content.orEmpty()) }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp)) {
            Text("${round.name} · ${label(round.type)}", style = MaterialTheme.typography.titleMedium)
            Text("Due ${whenText(round.endsAt)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
            round.instructions?.let { Text(it, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 8.dp)) }
            if (round.type == "quiz") {
                Button(onClick = { onQuiz(round.id, round.name) }, modifier = Modifier.padding(top = 12.dp)) { Text("Open quiz") }
                return@Column
            }
            OutlinedTextField(value = text, onValueChange = { text = it }, label = { Text("Your submission") }, minLines = 3, modifier = Modifier.fillMaxWidth().padding(top = 12.dp))
            message?.let { Text(it, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 6.dp)) }
            existing?.files?.forEach { f -> Text("Attached: ${f.name}", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 4.dp)) }
            val context = androidx.compose.ui.platform.LocalContext.current
            val picker = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.OpenDocument()) { uri ->
                if (uri != null) {
                    busy = true; message = "Uploading…"
                    scope.launch {
                        try {
                            val resolver = context.contentResolver
                            val name = resolver.query(uri, null, null, null, null)?.use { c ->
                                val col = c.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME)
                                if (col >= 0 && c.moveToFirst()) c.getString(col) else null
                            } ?: "file"
                            val mime = resolver.getType(uri) ?: "application/octet-stream"
                            val bytes = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { resolver.openInputStream(uri)?.use { it.readBytes() } }
                                ?: throw ApiException("Could not read that file.")
                            api.attachSubmissionFile(registrationId, round.id, existing, name, mime, bytes)
                            message = "File attached"; onSaved()
                        } catch (e: Exception) { message = friendly(e) }
                        busy = false
                    }
                }
            }
            androidx.compose.material3.OutlinedButton(enabled = !busy, onClick = { picker.launch(arrayOf("*/*")) }, modifier = Modifier.padding(top = 8.dp)) { Text("Attach a file (max 25 MB)") }
            Button(
                enabled = !busy && text.isNotBlank(),
                onClick = {
                    busy = true; message = null
                    scope.launch {
                        try { api.saveSubmission(registrationId, round.id, existing?.id, text); message = "Saved"; onSaved() } catch (e: Exception) { message = friendly(e) }
                        busy = false
                    }
                },
                modifier = Modifier.padding(top = 8.dp),
            ) { Text(if (existing == null) "Submit" else "Update") }
        }
    }
}

@Composable
private fun WalletTab(api: OrinApi) {
    var items by remember { mutableStateOf<List<CertificateRow>?>(null) }
    var skills by remember { mutableStateOf<List<PassportSkill>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) {
        try { items = api.certificates(); skills = api.passport() } catch (e: Exception) { error = friendly(e) }
    }
    if (skills.isNotEmpty()) {
        Text("Skill passport", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.padding(start = 16.dp, top = 16.dp))
        skills.take(8).forEach { s ->
            Text("${s.skill} · ${s.level}", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(start = 16.dp, top = 4.dp))
        }
    }
    Text("Certificates", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.padding(start = 16.dp, top = 16.dp))
    val list = items
    when {
        error != null -> Message(error!!)
        list == null -> Loading()
        list.isEmpty() -> Message("No certificates yet. They appear here when an organizer issues them.")
        else -> LazyColumn(contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(list, key = { it.id }) { c ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp)) {
                        Text(c.title, style = MaterialTheme.typography.titleMedium)
                        Text("${label(c.kind)} · ${whenText(c.issuedAt)}", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 2.dp))
                        Text("Verify code: ${c.code}", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 8.dp))
                    }
                }
            }
        }
    }
}

@Composable
private fun ScanTab(api: OrinApi) {
    var result by remember { mutableStateOf<CheckInResult?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    var manual by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    fun submit(raw: String) {
        // Same payload as the web scanner: orin:checkin:<registration id>
        val id = raw.trim().removePrefix("orin:checkin:")
        if (!Regex("^[0-9a-fA-F-]{36}$").matches(id)) { error = "That isn’t an Orin pass."; result = null; return }
        busy = true; error = null
        scope.launch {
            try { result = api.checkIn(id) } catch (e: Exception) { error = friendly(e); result = null }
            busy = false
        }
    }

    val scanner = rememberLauncherForActivityResult(ScanContract()) { r -> r.contents?.let { submit(it) } }

    Column(Modifier.fillMaxSize().padding(20.dp).verticalScroll(rememberScrollState())) {
        Text("Check-in", style = MaterialTheme.typography.headlineSmall)
        Text("Scan a participant’s pass at the door.", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 4.dp))
        Button(
            enabled = !busy,
            onClick = { scanner.launch(ScanOptions().setDesiredBarcodeFormats(ScanOptions.QR_CODE).setPrompt("Point at the participant’s QR").setBeepEnabled(false).setOrientationLocked(false)) },
            modifier = Modifier.fillMaxWidth().padding(top = 20.dp),
        ) { Text(if (busy) "Checking…" else "Scan QR code") }
        OutlinedTextField(value = manual, onValueChange = { manual = it }, label = { Text("Or paste a pass code") }, singleLine = true, modifier = Modifier.fillMaxWidth().padding(top = 16.dp))
        TextButton(enabled = !busy && manual.isNotBlank(), onClick = { submit(manual) }) { Text("Check in") }
        error?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 12.dp)) }
        result?.let { r ->
            Card(Modifier.fillMaxWidth().padding(top = 16.dp)) {
                Column(Modifier.padding(16.dp)) {
                    Text(if (r.already) "Already checked in" else "Checked in", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                    Text(r.fullName ?: "Participant", style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(top = 4.dp))
                    r.teamName?.let { Text("Team: $it", style = MaterialTheme.typography.bodySmall) }
                }
            }
        }
    }
}
