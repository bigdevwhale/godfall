pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        if (file(".host/maven").exists()) maven { url = uri(".host/maven") }
        google()
        mavenCentral()
    }
}
rootProject.name = "Godfall"
include(":app")
