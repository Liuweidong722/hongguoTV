plugins { kotlin("jvm"); application }

kotlin { jvmToolchain(17) }

dependencies {
    implementation(project(":core"))
    implementation("org.json:json:20240303")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    testImplementation("junit:junit:4.13.2")
}

application { mainClass.set("com.hongguotv.desktop.MainKt") }

tasks.test { useJUnit() }
