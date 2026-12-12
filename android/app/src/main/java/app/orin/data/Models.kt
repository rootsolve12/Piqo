package app.orin.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class SessionTokens(
    @SerialName("access_token") val accessToken: String,
    @SerialName("refresh_token") val refreshToken: String,
    val user: AuthUser,
)

@Serializable
data class AuthUser(val id: String, val email: String? = null)

@Serializable
data class EventSummary(
    val id: String,
    val title: String,
    val summary: String? = null,
    val category: String? = null,
    val mode: String = "in_person",
    val venue: String? = null,
    @SerialName("starts_at") val startsAt: String? = null,
    @SerialName("ends_at") val endsAt: String? = null,
    val status: String = "published",
    @SerialName("team_max") val teamMax: Int = 1,
    @SerialName("about_text") val about: String? = null,
    @SerialName("fee_amount") val feeAmount: Double? = null,
    @SerialName("fee_currency") val feeCurrency: String? = null,
)

@Serializable
data class EventRef(
    val title: String,
    @SerialName("starts_at") val startsAt: String? = null,
    val venue: String? = null,
)

@Serializable
data class MyRegistration(
    val id: String,
    @SerialName("event_id") val eventId: String,
    val status: String,
    @SerialName("checked_in_at") val checkedInAt: String? = null,
    @SerialName("team_id") val teamId: String? = null,
    @SerialName("created_at") val createdAt: String? = null,
    val events: EventRef? = null,
)

@Serializable
data class SignUpBody(val email: String, val password: String, val data: SignUpMeta)

@Serializable
data class SignUpMeta(
    @SerialName("full_name") val fullName: String,
    @SerialName("terms_accepted") val termsAccepted: String = "true",
    @SerialName("age_confirmed") val ageConfirmed: String = "true",
)

@Serializable
data class PkceBody(@SerialName("auth_code") val authCode: String, @SerialName("code_verifier") val codeVerifier: String)

@Serializable
data class ProfileGate(
    @SerialName("onboarded_at") val onboardedAt: String? = null,
    @SerialName("full_name") val fullName: String? = null,
    @SerialName("college_id") val collegeId: String? = null,
)

@Serializable
data class CollegeRow(val id: String, val name: String, val city: String? = null)

@Serializable
data class OnboardPatch(
    @SerialName("full_name") val fullName: String,
    @SerialName("college_id") val collegeId: String?,
    @SerialName("onboarded_at") val onboardedAt: String,
)

@Serializable
data class SignInBody(val email: String, val password: String)

@Serializable
data class OtpRequestBody(val email: String, @SerialName("create_user") val createUser: Boolean = false)

@Serializable
data class RecoverBody(val email: String)

@Serializable
data class NewPasswordBody(val password: String)

@Serializable
data class OtpVerifyBody(val email: String, val token: String, val type: String = "email")

@Serializable
data class RefreshBody(@SerialName("refresh_token") val refreshToken: String)

@Serializable
data class RegisterSoloBody(
    @SerialName("p_event") val event: String,
    @SerialName("p_answers") val answers: Map<String, String> = emptyMap(),
)

@Serializable
data class ApiError(val message: String? = null, @SerialName("msg") val msg: String? = null, @SerialName("error_description") val description: String? = null) {
    fun text(): String = message ?: description ?: msg ?: "Something went wrong"
}

@Serializable
data class RegisterTeamBody(
    @SerialName("p_event") val event: String,
    @SerialName("p_team_name") val teamName: String,
    @SerialName("p_answers") val answers: Map<String, String> = emptyMap(),
)

@Serializable
data class JoinTeamBody(
    @SerialName("p_join_code") val joinCode: String,
    @SerialName("p_answers") val answers: Map<String, String> = emptyMap(),
)

@Serializable
data class RoundSummary(
    val id: String,
    val name: String,
    val type: String,
    @SerialName("starts_at") val startsAt: String? = null,
    @SerialName("ends_at") val endsAt: String? = null,
    val instructions: String? = null,
)

@Serializable
data class AppNotification(
    val id: String,
    val title: String,
    val body: String? = null,
    @SerialName("read_at") val readAt: String? = null,
    @SerialName("created_at") val createdAt: String,
)

@Serializable
data class ReadPatch(@SerialName("read_at") val readAt: String)

@Serializable
data class SubmissionRow(
    val id: String,
    @SerialName("round_id") val roundId: String,
    val content: String? = null,
    val files: List<SubmittedFile> = emptyList(),
)

@Serializable
data class SubmittedFile(val name: String, val path: String, val size: Long? = null, val bucket: String? = null)

@Serializable
data class FilesPatch(val files: List<SubmittedFile>)

@Serializable
data class NewSubmissionFiles(
    @SerialName("round_id") val roundId: String,
    @SerialName("registration_id") val registrationId: String,
    val files: List<SubmittedFile>,
)

@Serializable
data class NewSubmission(
    @SerialName("round_id") val roundId: String,
    @SerialName("registration_id") val registrationId: String,
    val content: String,
)

@Serializable
data class SubmissionPatch(val content: String)

@Serializable
data class CertificateRow(
    val id: String,
    val kind: String,
    val title: String,
    @SerialName("verification_code") val code: String,
    @SerialName("issued_at") val issuedAt: String,
)

@Serializable
data class RoleRow(val role: String)

@Serializable
data class CheckInBody(@SerialName("p_registration") val registration: String)

@Serializable
data class CheckInResult(
    @SerialName("full_name") val fullName: String? = null,
    @SerialName("team_name") val teamName: String? = null,
    val already: Boolean = false,
)

@Serializable
data class JudgeAssignment(
    @SerialName("event_id") val eventId: String,
    val status: String,
    val events: EventRef? = null,
)

@Serializable
data class RespondInviteBody(@SerialName("p_event") val event: String, @SerialName("p_accept") val accept: Boolean)

@Serializable
data class QueueBody(@SerialName("p_event") val event: String)

@Serializable
data class QueueRow(
    @SerialName("submission_id") val submissionId: String,
    @SerialName("round_id") val roundId: String,
    @SerialName("round_name") val roundName: String,
    val label: String,
    val status: String,
    @SerialName("my_total") val myTotal: Double? = null,
)

@Serializable
data class RubricItem(val name: String, val max: Double)

@Serializable
data class RubricRow(val rubric: List<RubricItem> = emptyList())

@Serializable
data class SubmissionBody(val content: String? = null)

@Serializable
data class EvaluationBody(
    @SerialName("p_submission") val submission: String,
    @SerialName("p_criteria") val criteria: Map<String, Double>,
    @SerialName("p_comment") val comment: String? = null,
)

@Serializable
data class RoleOnly(val role: String)

@Serializable
data class PendingEvent(val id: String, val title: String, val summary: String? = null, @SerialName("starts_at") val startsAt: String? = null)

@Serializable
data class OrgRequest(
    val id: String,
    @SerialName("club_name") val clubName: String,
    val reason: String? = null,
    @SerialName("created_at") val createdAt: String,
)

@Serializable
data class ReviewRequestBody(
    @SerialName("p_request") val request: String,
    @SerialName("p_approve") val approve: Boolean,
)

@Serializable
data class TransitionBody(
    @SerialName("p_event") val event: String,
    @SerialName("p_to") val to: String,
    @SerialName("p_note") val note: String? = null,
)

@Serializable
data class PlatformFlags(val circles: Boolean = true, val careers: Boolean = true)

/** Maintenance mode and feature switches set by a super admin (platform_status). */
@Serializable
data class PlatformStatus(
    val maintenance: Boolean = false,
    @SerialName("maintenance_message") val message: String? = null,
    val flags: PlatformFlags = PlatformFlags(),
)

@Serializable
data class AccountRow(
    val role: String? = null,
    @SerialName("suspended_at") val suspendedAt: String? = null,
    @SerialName("suspended_reason") val suspendedReason: String? = null,
)

@Serializable
data class CircleRow(val id: String, val name: String, val description: String? = null)

@Serializable
data class CircleMemberRow(@SerialName("circle_id") val circleId: String)

@Serializable
data class CirclePostRow(
    val id: String,
    val kind: String,
    val title: String,
    val body: String,
    @SerialName("created_at") val createdAt: String,
    @SerialName("circle_votes") val votes: List<CountRow> = emptyList(),
    @SerialName("circle_replies") val replies: List<CountRow> = emptyList(),
) {
    val voteCount: Int get() = votes.firstOrNull()?.count ?: 0
    val replyCount: Int get() = replies.firstOrNull()?.count ?: 0
}

@Serializable
data class CountRow(val count: Int = 0)

@Serializable
data class VoteRow(@SerialName("post_id") val postId: String)

@Serializable
data class NewVoteBody(@SerialName("post_id") val postId: String)

@Serializable
data class ReplyRow(val id: String, val body: String, @SerialName("created_at") val createdAt: String, val profiles: ReplyAuthor? = null)

@Serializable
data class ReplyAuthor(@SerialName("full_name") val fullName: String = "")

@Serializable
data class NewReplyBody(@SerialName("post_id") val postId: String, val body: String)

@Serializable
data class JoinCircleBody(@SerialName("circle_id") val circleId: String)

@Serializable
data class NewPostBody(@SerialName("circle_id") val circleId: String, val kind: String, val title: String, val body: String)

@Serializable
data class OpportunityRow(
    val id: String,
    val title: String,
    val company: String,
    val location: String? = null,
    val kind: String,
    val duration: String? = null,
    val compensation: String? = null,
    val skills: List<String> = emptyList(),
)

@Serializable
data class ApplicationRow(@SerialName("opportunity_id") val opportunityId: String, val status: String)

@Serializable
data class ApplyBody(@SerialName("opportunity_id") val opportunityId: String)

@Serializable
data class TicketRow(val id: String, val subject: String, val status: String, val category: String)

@Serializable
data class MessageRow(val id: String, val body: String, @SerialName("is_staff") val isStaff: Boolean, @SerialName("created_at") val createdAt: String)

@Serializable
data class NewTicketBody(val subject: String, val category: String)

@Serializable
data class NewMessageBody(@SerialName("ticket_id") val ticketId: String, val body: String)

@Serializable
data class IdOnly(val id: String)

@Serializable
data class QuizAttempt(
    val id: String,
    val deadline: String? = null,
    val answers: Map<String, Int> = emptyMap(),
    @SerialName("submitted_at") val submittedAt: String? = null,
    val score: Double? = null,
    @SerialName("max_score") val maxScore: Double? = null,
)

@Serializable
data class QuizQuestion(val id: String, val position: Int = 0, val prompt: String, val options: List<String>, val marks: Double = 1.0)

@Serializable
data class QuizPayload(val attempt: QuizAttempt, val questions: List<QuizQuestion>)

@Serializable
data class QuizStartBody(@SerialName("p_round") val round: String)

@Serializable
data class QuizSaveBody(
    @SerialName("p_attempt") val attempt: String,
    @SerialName("p_question") val question: String,
    @SerialName("p_choice") val choice: Int?,
)

@Serializable
data class QuizSubmitBody(@SerialName("p_attempt") val attempt: String)

@Serializable
data class AnnouncementRow(val id: String, val title: String, val body: String, @SerialName("created_at") val createdAt: String)

@Serializable
data class TeamTaskRow(val id: String, val title: String, val status: String, val priority: String = "medium")

@Serializable
data class NewTaskBody(@SerialName("team_id") val teamId: String, val title: String)

@Serializable
data class TaskStatusPatch(val status: String)

@Serializable
data class ChannelRow(val id: String, val name: String)

@Serializable
data class TeamMessageRow(val id: String, val body: String, @SerialName("created_at") val createdAt: String, val profiles: ReplyAuthor? = null)

@Serializable
data class NewTeamMessageBody(@SerialName("team_id") val teamId: String, @SerialName("channel_id") val channelId: String, val body: String)

@Serializable
data class MentorRequestRow(
    val id: String,
    val topic: String,
    val message: String,
    val status: String,
    val answer: String? = null,
    @SerialName("answered_at") val answeredAt: String? = null,
    @SerialName("created_at") val createdAt: String? = null,
)

@Serializable
data class NewMentorRequest(
    @SerialName("college_id") val collegeId: String,
    val topic: String,
    val message: String,
)

@Serializable
data class ProfileEditRow(
    @SerialName("full_name") val fullName: String = "",
    val headline: String? = null,
    val bio: String? = null,
    @SerialName("college_id") val collegeId: String? = null,
)

@Serializable
data class ProfileTextPatch(val headline: String, val bio: String)

@Serializable
data class ChangeCollegeBody(@SerialName("p_college") val college: String)
