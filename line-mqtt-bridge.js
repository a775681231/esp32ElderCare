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
// Line Webhook Endpoint
app.post('/webhook', (req, res) => {
    // Debug: Log everything
    console.log('📨 Webhook received!');
    // console.log(JSON.stringify(req.body, null, 2)); // Uncomment for full JSON log

    const events = req.body.events || [];

    if (events.length === 0) {
        console.log('⚠️ No events in webhook body. (Did you just click Verify?)');
    }

    events.forEach(async (event) => {
        if (event.type === 'message' && event.message.type === 'text') {
            const text = event.message.text;
            console.log(`📩 Received LINE message: "${text}"`);

            let statusToSend = null;

            // Logic to map LINE text to MQTT Status
            if (text.includes('已補充水分') || text.includes('我已喝水')) {
                statusToSend = 'WATER_CONFIRMED';
            } else if (text.includes('已吃藥') || text.includes('我已吃藥')) {
                statusToSend = 'MEDICINE_CONFIRMED';
            } else {
                console.log(`ℹ️ Message ignored (no keywords): ${text}`);
            }

            // Publish to MQTT if matched
            if (statusToSend) {
                const payload = JSON.stringify({
                    status: statusToSend,
                    source: 'LINE',
                    timestamp: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
                    location: 'Home',
                    debug_msg: 'Bridge_Forwarded'
                });

                client.publish(MQTT_TOPIC, payload, { qos: 0 }, (err) => {
                    if (err) console.error('❌ MQTT Publish error:', err);
                    else console.log(`🚀 Published to MQTT [${MQTT_TOPIC}]: ${payload}`);
                });
            }
        }
    });

    res.status(200).send('OK');
});

// Manual Test Endpoint (For Browser)
app.get('/test', (req, res) => {
    const payload = JSON.stringify({
        status: 'WATER_CONFIRMED',
        source: 'BRIDGE_TEST',
        timestamp: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
        location: 'Cloud_Test'
    });

    client.publish(MQTT_TOPIC, payload, { qos: 0 }, (err) => {
        if (err) return res.status(500).send(`Error: ${err}`);
        console.log(`🧪 Test message published: ${payload}`);
        res.send(`
            <h1>Test Message Sent Successfully!</h1>
            <p><strong>Action:</strong> Published <code>WATER_CONFIRMED</code> to MQTT.</p>
            <p>Please check your Dashboard now. The progress bar should have increased.</p>
            <hr>
            <pre>${payload}</pre>
        `);
    });
});

// Start Server
app.listen(PORT, () => {
    console.log(`\n🌐 LINE-MQTT Bridge Server running on port ${PORT}`);
    console.log(`Using ngrok? Run: ngrok http ${PORT}`);
});
