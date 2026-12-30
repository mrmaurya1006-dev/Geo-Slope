"""Synthetic test of the HTTP hardware input. Stop before using real sensors."""
from urllib.request import Request, urlopen
import json, time
for i in range(8):
    data=dict(soil=45+i,rain=25 if 2<=i<=4 else 3,tilt=1.1,vibration=.012,
              packet=i,rssi=-73,snr=9,battery=90,lat=12.9716,lon=77.5946)
    req=Request('http://127.0.0.1:8765/api/packet',json.dumps(data).encode(),
                {'Content-Type':'application/json'})
    print('TEST',i,urlopen(req,timeout=3).read())
    time.sleep(3)
