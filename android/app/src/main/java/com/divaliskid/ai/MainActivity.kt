package com.divaliskid.ai

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

class MainActivity : Activity() {
    private lateinit var status: TextView
    private val ink = Color.rgb(24, 24, 27)
    private val muted = Color.rgb(105, 105, 112)
    private val line = Color.rgb(232, 232, 235)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        renderHome()
    }

    private fun renderHome() {
        val page = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(28), dp(20), dp(30))
            setBackgroundColor(Color.WHITE)
        }
        val scroll = ScrollView(this).apply { addView(page) }

        page.addView(label("D I V A L I S K I D   A I", 11, muted, true))
        page.addView(label("Your AI, all in one place.", 28, ink, true, 14))
        page.addView(label("Chat, create, research and organize your work from one workspace.", 15, muted, false, 8))
        status = label("Android app interface · setup stage", 12, muted, false, 20)
        page.addView(status)

        page.addView(section("AI WORKSPACE"))
        addFeature(page, "AI Chat", "Talk with your unified DivaLiskid AI assistant.")
        addFeature(page, "Power Research", "Organize research questions, sources and reports.")
        addFeature(page, "Coding & App Builder", "Plan and work on code and app projects.")
        addFeature(page, "Creative Studio", "Prepare image, video, audio and writing projects.")
        addFeature(page, "Documents & Learning", "Organize files, PDFs, study plans and translation.")
        addFeature(page, "Projects & Memory", "Keep project notes and user-controlled context.")

        page.addView(section("PHONE ASSISTANT"))
        addFeature(page, "Hey DivaLiskid", "Wake phrase and voice conversation setup. Voice engine is not connected yet.")
        addFeature(page, "App Awareness", "Choose which app-awareness permissions to configure later.")
        addFeature(page, "Screen Activity", "Review visible screen-sharing session controls and stop options.")

        val voiceButton = Button(this).apply {
            text = "Set up voice assistant"
            setOnClickListener { status.text = "Voice assistant interface is ready. Native wake-word and speech engines are not connected yet." }
        }
        page.addView(voiceButton, params(top = 12))

        val webButton = Button(this).apply {
            text = "Open DivaLiskid AI workspace"
            setOnClickListener {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse("https://divaliskid-ai.bellanisky85.workers.dev/"))
                startActivity(intent)
            }
        }
        page.addView(webButton, params(top = 8))

        page.addView(section("PERMISSION SETUP"))
        page.addView(label("Permissions will be requested only when their feature is enabled and the Android system requires approval. Screen capture and app-awareness sessions must remain visible and controllable by you.", 13, muted, false, 5))
        page.addView(label("No background screen recording or hidden access is performed by this setup screen.", 12, muted, false, 10))

        page.addView(label("DivaLiskid AI · Android companion app shell", 11, muted, false, 28))
        setContentView(scroll)
    }

    private fun section(text: String): TextView = label(text, 11, muted, true, 24)

    private fun addFeature(parent: LinearLayout, title: String, description: String) {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(15), dp(13), dp(15), dp(13))
            setBackgroundColor(Color.rgb(248, 248, 249))
        }
        card.addView(label(title, 16, ink, true))
        card.addView(label(description, 12, muted, false, 5))
        parent.addView(card, params(top = 8))
    }

    private fun label(text: String, size: Int, color: Int, bold: Boolean, top: Int = 0): TextView =
        TextView(this).apply {
            this.text = text
            textSize = size.toFloat()
            setTextColor(color)
            if (bold) setTypeface(typeface, android.graphics.Typeface.BOLD)
            if (top > 0) setPadding(0, dp(top), 0, 0)
        }

    private fun params(top: Int = 0) = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { if (top > 0) topMargin = dp(top) }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()
}
