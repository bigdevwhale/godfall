import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.devtools.ksp")
}
val webRoot = rootDir.parentFile
val webFiles = listOf("index.html","style.css") + Regex("""(?:src|href)="([\w-]+\.js)"""")
    .findAll(webRoot.resolve("index.html").readText()).map { it.groupValues[1] }
val webAssets = webFiles.flatMap { name ->
    Regex("""assets/[\w-]+\.(?:png|ttf)""").findAll(webRoot.resolve(name).readText()).map { it.value }.toList()
}.distinct()
val included = webFiles + webAssets + "assets/Alegreya.txt"
val generated = layout.buildDirectory.dir("generated/gameAssets")
val syncGameAssets by tasks.registering(Sync::class) {
    from(webRoot) { include(included) }
    into(generated.map { it.dir("game") })
    doFirst {
        included.forEach { check(webRoot.resolve(it).isFile) { "Missing game file $it" } }
        check("ui.js" in included && "game.js" in included)
    }
}
android {
    namespace = "game.godfall.android"
    compileSdk = 36
    defaultConfig {
        applicationId = "game.godfall.android"
        minSdk = 29
        targetSdk = 36
        versionCode = System.getenv("VERSION_CODE")?.toIntOrNull() ?: 15
        versionName = System.getenv("VERSION_NAME") ?: "0.10.0"
    }
    sourceSets["main"].assets.srcDir(generated)
    signingConfigs.getByName("debug") {
        val local = rootDir.resolve(".host/local-debug.jks")
        if (local.exists()) storeFile = local
    }
    val releaseStore = System.getenv("SIGNING_STORE_FILE")?.let { file(it) }?.takeIf { it.isFile }
    if (releaseStore != null) signingConfigs.create("release") {
        storeFile = releaseStore
        storePassword = System.getenv("SIGNING_STORE_PASSWORD")
        keyAlias = System.getenv("SIGNING_KEY_ALIAS")
        keyPassword = System.getenv("SIGNING_KEY_PASSWORD") ?: System.getenv("SIGNING_STORE_PASSWORD")
    }
    buildTypes {
        debug { applicationIdSuffix = ".dev" }
        release {
            signingConfig = if (releaseStore != null) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures { buildConfig = false }
}
tasks.named("preBuild") { dependsOn(syncGameAssets) }
kotlin { compilerOptions.jvmTarget.set(JvmTarget.JVM_17) }
ksp { arg("room.schemaLocation", "$projectDir/schemas") }
dependencies {
    implementation("androidx.lifecycle:lifecycle-runtime-android:2.9.4")
    implementation("androidx.lifecycle:lifecycle-viewmodel-android:2.9.4")
    implementation("androidx.lifecycle:lifecycle-viewmodel-savedstate-android:2.9.4")
    implementation("androidx.lifecycle:lifecycle-livedata-core:2.9.4")
    implementation("androidx.savedstate:savedstate-android:1.3.3")
    implementation("androidx.activity:activity:1.11.0")
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.room:room-runtime-android:2.8.4")
    ksp("androidx.room:room-compiler:2.8.4")
    implementation("androidx.datastore:datastore-preferences-android:1.1.7")
    implementation("org.jspecify:jspecify:1.0.0")
}
