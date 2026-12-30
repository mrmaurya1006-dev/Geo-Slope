# Geo Slope

## Judging demo

Open index.html in Chrome or Edge. No installation, sign-in or internet is required for simulation. Click Open dashboard, choose a metric and change the history range. Click Simulate rainfall and check Alerts. Return to Dashboard and click End rainfall to show recovery. Export CSV saves all retained readings for the active source. The time column t is Unix milliseconds.

Simulation starts with 15 minutes of generated readings and updates every 3 seconds. Location, node marker, link data and battery in simulation are illustrative. Refresh starts the site in simulation. Hardware and simulation use separate browser storage for up to 8,000 readings and 300 events per mode, subject to browser limits. At 3 seconds per packet this covers about 6 hours 40 minutes. The 24-hour window shows available samples only. Use one active tab. Monitoring requires the page to stay open and active. Browsers may suspend background tabs. Changing file path, browser, port or device can change storage.

## Connect one LoRa receiver

The browser expects decoded, calibrated readings from your gateway. Adapt the gateway output to match the example. A raw LoRa radio cannot connect directly to the page.

    {"soil":42.1,"rain":2.4,"tilt":1.23,"vibration":0.012,"rssi":-76,"packet":125,"snr":8.5,"lat":12.9716,"lon":77.5946,"battery":92}

Required numbers are soil moisture (%), rain rate (mm/h), tilt (degrees), vibration (g), RSSI (dBm) and integer packet ID. Optional numbers are snr (dB), lat and lon (decimal degrees) and battery (%). Send one packet every 3 seconds. A gap over 15 seconds triggers a disconnection. The latest packet received by the gateway determines connectivity. Do not resend cached readings as fresh ones.

- USB serial. Open the site in desktop Chrome or Edge, preferably via localhost below. Close Arduino Serial Monitor. Select Simulation mode → Hardware → Connect USB, then choose the port. Use 115200 baud, one JSON object per line with a newline. USB takes priority while connected.
- Local HTTP. With Python 3.9+ installed, double-click Start-Windows.bat or run python server.py in this folder. Visit http://localhost:8765 and select Hardware. Keep the terminal open. Send POST requests to http://127.0.0.1:8765/api/packet using Content-Type application/json. The server keeps only the latest packet in memory. The page polls once per second and can miss faster transmissions. Ctrl+C stops the server.
- Test HTTP without a gateway. In another terminal run python test_sender.py. Eight synthetic packets exercise the hardware route, including high rainfall, recovery and then timeout. This writes synthetic readings to hardware history. Use a separate private browser session for this test.
- Trusted private network only. For a separate Wi-Fi gateway or phone viewer run python server.py --lan instead. Use the laptop's LAN IPv4 address in place of 127.0.0.1 and allow port 8765 only on your private network. No authentication or encryption is included. Do not expose this server to the internet. Each viewer records its own history. USB readings remain in the connected browser.

## Camera

Use device camera requests permission on the viewing device. Use localhost for camera access on the laptop. To view a phone from the laptop, start a local MJPEG stream on the phone, join the same private Wi-Fi or hotspot and paste the direct video URL into Mobile camera. A phone app or camera that supplies MJPEG is required. Allow local network access if prompted. Stop feed or leave the dashboard to end viewing. No video is recorded.

## Limits

Thresholds in app.js are example values for demonstrating UI behavior. They have no site-specific calibration or validation. Do not rely on this project for hazard prediction, safety decisions or emergency warnings.
