import json

with open('final_analytics.json', 'r') as f:
    data = json.load(f)

print('Analytics Response:')
print(f'  totalEarnings: ${data.get("totalEarnings", 0)}')
print(f'  totalTips: {data.get("totalTips", 0)}')  
print(f'  avgTip: ${data.get("avgTip", 0):.2f}')
print(f'  todayEarnings: ${data.get("todayEarnings", 0)}')
print(f'  weekEarnings: ${data.get("weekEarnings", 0)}')

if data.get("totalEarnings", 0) == 0:
    print("❌ ISSUE: Still returning zeros!")
else:
    print("✅ SUCCESS: Analytics showing correct values!")