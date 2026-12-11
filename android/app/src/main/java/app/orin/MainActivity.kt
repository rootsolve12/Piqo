package app.orin

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import app.orin.data.OrinApi
import app.orin.ui.EventDetailScreen
import app.orin.ui.HomeScreen
import app.orin.ui.OrinTheme
import app.orin.ui.SignInScreen
import app.orin.ui.WelcomeScreen
import app.orin.ui.QuizScreen
import app.orin.ui.ReviewQueueScreen
import app.orin.ui.ReviewScreen
import app.orin.ui.TicketScreen
import app.orin.ui.TeamSpaceScreen
import app.orin.ui.WorkspaceScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val api = OrinApi(applicationContext)
        setContent { OrinTheme { OrinApp(api) } }
    }
}

@Composable
fun OrinApp(api: OrinApi) {
    val nav = rememberNavController()
    var signedIn by remember { mutableStateOf(api.signedIn) }
    val context = androidx.compose.ui.platform.LocalContext.current
    val ui = remember { context.getSharedPreferences("orin_ui", android.content.Context.MODE_PRIVATE) }
    val start = when {
        signedIn -> "home"
        ui.getBoolean("welcome_seen", false) -> "sign-in"
        else -> "welcome"
    }
    NavHost(navController = nav, startDestination = start) {
        composable("welcome") {
            WelcomeScreen {
                ui.edit().putBoolean("welcome_seen", true).apply()
                nav.navigate("sign-in") { popUpTo("welcome") { inclusive = true } }
            }
        }
        composable("sign-in") {
            SignInScreen(api) {
                signedIn = true
                nav.navigate("home") { popUpTo("sign-in") { inclusive = true } }
            }
        }
        composable("home") {
            HomeScreen(
                api,
                onEvent = { nav.navigate("event/$it") },
                onTicket = { id, title -> nav.navigate("ticket/$id/${android.net.Uri.encode(title)}") },
                onWorkspace = { e, r, t -> nav.navigate("workspace/$e/$r/${android.net.Uri.encode(t)}") },
                onTeam = { id, t -> nav.navigate("team/$id/${android.net.Uri.encode(t)}") },
                onJudge = { e, t -> nav.navigate("judge/$e/${android.net.Uri.encode(t)}") },
                onSignOut = {
                    api.signOut()
                    signedIn = false
                    nav.navigate("sign-in") { popUpTo("home") { inclusive = true } }
                },
            )
        }
        composable("event/{id}", arguments = listOf(navArgument("id") { type = NavType.StringType })) {
            EventDetailScreen(api, it.arguments!!.getString("id")!!, onBack = { nav.popBackStack() })
        }
        composable("workspace/{event}/{reg}/{title}") {
            val a = it.arguments!!
            WorkspaceScreen(api, a.getString("event")!!, a.getString("reg")!!, a.getString("title").orEmpty(), onQuiz = { r, t -> nav.navigate("quiz/$r/${android.net.Uri.encode(t)}") }, onBack = { nav.popBackStack() })
        }
        composable("team/{team}/{title}") {
            TeamSpaceScreen(api, it.arguments!!.getString("team")!!, it.arguments!!.getString("title").orEmpty(), onBack = { nav.popBackStack() })
        }
        composable("quiz/{round}/{title}") {
            QuizScreen(api, it.arguments!!.getString("round")!!, it.arguments!!.getString("title").orEmpty(), onBack = { nav.popBackStack() })
        }
        composable("judge/{event}/{title}") {
            val a = it.arguments!!
            val eventId = a.getString("event")!!
            ReviewQueueScreen(
                api, eventId, a.getString("title").orEmpty(),
                onOpen = { r -> nav.navigate("review/${r.submissionId}/${r.roundId}/${android.net.Uri.encode(r.label)}") },
                onBack = { nav.popBackStack() },
            )
        }
        composable("review/{sub}/{round}/{label}") {
            val a = it.arguments!!
            ReviewScreen(api, a.getString("sub")!!, a.getString("round")!!, a.getString("label").orEmpty(), onBack = { nav.popBackStack() })
        }
        composable("ticket/{id}/{title}") {
            TicketScreen(it.arguments!!.getString("id")!!, it.arguments!!.getString("title").orEmpty(), onBack = { nav.popBackStack() })
        }
    }
}
