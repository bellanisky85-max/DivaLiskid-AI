package com.divaliskid.ai

import android.app.Activity
import android.os.Bundle
import android.graphics.Color
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.EditText

class MainActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(32, 48, 32, 32)
            setBackgroundColor(Color.WHITE)
        }

        val title = TextView(this).apply {
            text = "👑 DivaLiskid AI"
            textSize = 28f
            setTextColor(Color.BLACK)
            gravity = Gravity.CENTER
        }

        val description = TextView(this).apply {
            text = "Your all-in-one AI workspace"
            textSize = 17f
            gravity = Gravity.CENTER
            setPadding(0, 20, 0, 30)
        }

        val status = TextView(this).apply {
            text = "Android device integration"
            textSize = 18f
            setTextColor(Color.DKGRAY)
            gravity = Gravity.CENTER
        }

        val commandInput = EditText(this).apply {
            hint = "Enter a command..."
            textSize = 16f
        }

        val voiceButton = Button(this).apply {
            text = "Voice Assistant"
            isEnabled = false
            setOnClickListener {
                status.text = "Voice assistant setup is coming next."
            }
        }

        val deviceButton = Button(this).apply {
            text = "Device Features"
            setOnClickListener {
                status.text =
                    "Device integration setup is in progress."
            }
        }

        layout.addView(title)
        layout.addView(description)
        layout.addView(status)
        layout.addView(commandInput)
        layout.addView(voiceButton)
        layout.addView(deviceButton)

        setContentView(layout)
    }
}
