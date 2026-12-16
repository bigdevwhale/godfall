package game.godfall.android

import android.annotation.SuppressLint
import android.content.Context
import android.os.Bundle
import androidx.activity.result.contract.ActivityResultContracts
import java.io.ByteArrayOutputStream
import android.webkit.*
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.*
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import androidx.room.*
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.io.ByteArrayInputStream
import java.util.concurrent.Executors
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.json.JSONObject

@Entity
data class Checkpoint(@PrimaryKey val slot: Int, val json: String)

@Dao
interface Saves {
    @Query("SELECT * FROM Checkpoint ORDER BY slot") fun read(): List<Checkpoint>
    @Insert(onConflict = OnConflictStrategy.REPLACE) fun put(value: Checkpoint)
    @Transaction fun commit(data: String) {
        read().firstOrNull { it.slot == 0 }?.let { put(it.copy(slot = 1)) }
        put(Checkpoint(0, data))
    }
}

@Database(entities = [Checkpoint::class], version = 1)
abstract class ChronicleDb : RoomDatabase() { abstract fun saves(): Saves }
private val Context.settings by preferencesDataStore("options")
private val optionsKey = stringPreferencesKey("display")
private const val origin = "https://appassets.androidplatform.net"
private const val start = "$origin/assets/game/index.html"

class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private companion object {
        val io = Executors.newSingleThreadExecutor()
        var database: ChronicleDb? = null
    }

    private var exportData: ByteArray? = null
    private fun fileReply(status: String, data: String? = null) {
        val result = JSONObject().put("fileStatus", status).put("text", data).toString()
        runOnUiThread {
            if (!isDestroyed && web.url == start)
                web.evaluateJavascript("window.fileResult?.($result)", null)
        }
    }
    private val saveFile = registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        val bytes = exportData
        exportData = null
        if (uri == null) fileReply("cancel")
        else if (bytes == null) fileReply("error")
        else io.execute {
            runCatching {
                requireNotNull(contentResolver.openOutputStream(uri, "wt")).use { it.write(bytes) }
            }.fold({ fileReply("saved") }, { fileReply("error") })
        }
    }
    private val readFile = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri == null) fileReply("cancel")
        else io.execute {
            runCatching {
                requireNotNull(contentResolver.openInputStream(uri)).use { input ->
                    val out = ByteArrayOutputStream()
                    val buffer = ByteArray(8192)
                    while (true) {
                        val count = input.read(buffer)
                        if (count < 0) break
                        require(out.size() + count <= 1048576)
                        out.write(buffer, 0, count)
                    }
                    out.toString("UTF-8")
                }
            }.fold({ fileReply("import", it) }, { fileReply("error") })
        }
    }
    private fun dispatch(raw: String): String {
        val db = database ?: Room.databaseBuilder(applicationContext, ChronicleDb::class.java, "chronicle.db")
            .build().also { database = it }
        val saves = db.saves()
        val message = JSONObject(raw)
        when (message.getString("op")) {
            "load" -> {
                val snapshots = saves.read()
                val result = snapshots.firstNotNullOfOrNull { entry ->
                    runCatching { validate(entry.json).put("recovered", entry.slot != 0) }.getOrNull()
                } ?: JSONObject().put("error", snapshots.isNotEmpty())
                val options = runBlocking { applicationContext.settings.data.first()[optionsKey] }
                return result.put("options", options?.let { JSONObject(it) }).toString()
            }
            "save" -> {
                val state = message.getJSONObject("state").toString()
                validate(state)
                saves.commit(state)
            }
            "options" -> {
                val options = message.getJSONObject("options").toString()
                runBlocking { applicationContext.settings.edit { it[optionsKey] = options } }
            }
            else -> error("Unknown operation")
        }
        return """{"ok":true}"""
    }
    private fun validate(s: String) = JSONObject(s).apply {
        require(getInt("version") == 1 && has("run"))
        getJSONArray("gods")
        if (!isNull("run")) getJSONObject("run").apply {
            require(getInt("h") in 0..10 && getJSONArray("route").length() == 3)
            getJSONArray("deck")
            getJSONArray("team")
            getJSONObject("map").getJSONArray("seen")
            require(getInt("act") in 0..2)
            if (getString("mode") == "battle") getJSONObject("b").getJSONArray("units")
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val frame = FrameLayout(this)
        setContentView(frame)
        ViewCompat.setOnApplyWindowInsetsListener(frame) { v, insets ->
            val mask = WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime()
            val safe = insets.getInsets(mask)
            v.setPadding(safe.left, safe.top, safe.right, safe.bottom)
            insets
        }
        val assets = WebViewAssetLoader.Builder().addPathHandler(
            "/assets/", WebViewAssetLoader.AssetsPathHandler(applicationContext)
        ).build()
        web = WebView(this)
        frame.addView(web, -1, -1)
        WebView.setWebContentsDebuggingEnabled((applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0)
        web.setBackgroundColor(getColor(R.color.ink))
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            blockNetworkLoads = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            textZoom = 100
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = true
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse {
                return assets.shouldInterceptRequest(r.url)
                    ?: WebResourceResponse("text/plain", "utf-8", 403, "Blocked", emptyMap(), ByteArrayInputStream(byteArrayOf()))
            }
            override fun onPageFinished(v: WebView, url: String) {
                if (url != start) return
                v.evaluateJavascript("typeof boot === 'function' && typeof structuredClone === 'function' && typeof HTMLDialogElement === 'function' && CSS.supports('selector(:has(*))')") { ok ->
                    if (ok != "true" && !isDestroyed && !isFinishing) {
                        android.app.AlertDialog.Builder(this@MainActivity)
                            .setMessage("Игра не запустилась. Проверьте обновления Android System WebView и свободное место.")
                            .setPositiveButton("Повторить") { _, _ -> web.reload() }
                            .setNegativeButton("Выйти") { _, _ -> finish() }.show()
                    }
                }
            }
            override fun onRenderProcessGone(v: WebView, detail: RenderProcessGoneDetail): Boolean {
                frame.removeView(v)
                recreate()
                return true
            }
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "Chronicle", setOf(origin)) { view, msg, source, main, reply ->
                if (!main || source.toString() != origin || view.url != start) return@addWebMessageListener
                val raw = msg.data ?: return@addWebMessageListener
                if (raw.length > 1024 * 1024) return@addWebMessageListener
                if (raw == """{"op":"pulse"}""") {
                    view.performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS)
                    return@addWebMessageListener
                }
                if (raw.startsWith("""{"op":"export",""") || raw == """{"op":"import"}""") {
                    runCatching {
                        if (raw.contains(""""op":"export"""")) {
                            exportData = JSONObject(raw).getJSONObject("state").toString().toByteArray()
                            require(exportData!!.size <= 1048576)
                            saveFile.launch("Godfall.json")
                        } else readFile.launch(arrayOf("application/json", "text/plain", "application/octet-stream"))
                    }.onFailure { exportData = null; fileReply("error") }
                    return@addWebMessageListener
                }
                io.execute {
                    val result = runCatching { dispatch(raw) }.getOrDefault("""{"error":true}""")
                    runOnUiThread { if (!isDestroyed) reply.postMessage(result) }
                }
            }
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("window.godfallBack?.() === true") {
                    if (it != "true") moveTaskToBack(true)
                }
            }
        })
        web.loadUrl(start)
    }

    override fun onWindowFocusChanged(focus: Boolean) {
        super.onWindowFocusChanged(focus)
        if (focus) WindowCompat.getInsetsController(window, window.decorView).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
    }
    override fun onResume() { super.onResume(); web.onResume() }
    override fun onPause() { web.onPause(); super.onPause() }
    override fun onDestroy() {
        (web.parent as? FrameLayout)?.removeView(web)
        web.destroy()
        super.onDestroy()
    }
}
