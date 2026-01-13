const express = require('express');
const mqtt = require('mqtt');
const bodyParser = require('body-parser');

// === CONFIGURATION ===
const PORT = 3000;
const MQTT_BROKER = 'mqtt://broker.hivemq.com';
const MQTT_TOPIC = 'elder/greeting';
const CLIENT_ID = 'LINE_Bridge_' + Math.random().toString(16).substr(2, 8);

// Setup Express (Web Server)
const app = express();
app.use(bodyParser.json());

// Setup MQTT Client
console.log(`Connecting to MQTT Broker: ${MQTT_BROKER}...`);
const client = mqtt.connect(MQTT_BROKER, { clientId: CLIENT_ID });

client.on('connect', () => {
    console.log('✅ MQTT Connected!');
});

client.on('error', (err) => {
    console.error('❌ MQTT Error:', err);
});

// Line Webhook Endpoint
app.post('/webhook', (req, res) => {
    const events = req.body.events || [];

    events.forEach(async (event) => {
        if (event.type === 'message' && event.message.type === 'text') {
            const text = event.message.text;
            console.log(`📩 Received LINE message: ${text}`);

            let statusToSend = null;

            // Logic to map LINE text to MQTT Status
            if (text.includes('已補充水分') || text.includes('我已喝水')) {
                statusToSend = 'WATER_CONFIRMED';
            } else if (text.includes('已吃藥') || text.includes('我已吃藥')) {
                statusToSend = 'MEDICINE_CONFIRMED';
            }

            // Publish to MQTT if matched
            if (statusToSend) {
                const payload = JSON.stringify({
                    status: statusToSend,
                    source: 'LINE',
                    timestamp: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
                    location: 'Home' // Default location
                });

                client.publish(MQTT_TOPIC, payload, { qos: 0 }, (err) => {
                    if (err) console.error('❌ Publish error:', err);
                    else console.log(`🚀 Published to MQTT [${MQTT_TOPIC}]: ${payload}`);
                });
            }
        }
    });

    res.status(200).send('OK');
});

// Start Server
app.listen(PORT, () => {
    console.log(`\n🌐 LINE-MQTT Bridge Server running on port ${PORT}`);
    console.log(`Using ngrok? Run: ngrok http ${PORT}`);
});
