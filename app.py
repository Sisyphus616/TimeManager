from flask import Flask, render_template, request, jsonify, redirect, url_for
import json
import os
import uuid
from datetime import datetime, timedelta
from collections import defaultdict

app = Flask(__name__)
DATA_FILE = 'data.json'

# --- 数据处理辅助函数 ---
def load_events():
    if not os.path.exists(DATA_FILE):
        return []
    with open(DATA_FILE, 'r', encoding='utf-8') as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return []

def save_events(events):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(events, f, ensure_ascii=False, indent=2)

# --- 路由 ---

@app.route('/')
def month_view():
    """主界面：月视图"""
    # 获取 URL 参数中的年份和月份，默认当前时间
    year = request.args.get('year', datetime.now().year, type=int)
    month = request.args.get('month', datetime.now().month, type=int)
    
    events = load_events()
    
    # 聚合逻辑：按日期分组，计算每个事件名称的总时长
    # 结构: { "2023-10-27": { "Study": 120, "Game": 30 } }
    daily_stats = defaultdict(lambda: defaultdict(int))
    
    for e in events:
        start_dt = datetime.fromisoformat(e['start'])
        end_dt = datetime.fromisoformat(e['end'])
        date_str = start_dt.strftime('%Y-%m-%d')
        
        # 只处理当前请求月份的数据
        if start_dt.year == year and start_dt.month == month:
            duration = (end_dt - start_dt).total_seconds() / 60  # 分钟
            daily_stats[date_str][e['name']] += duration

    # 提取每一天时长最长的两个事件
    display_data = {}
    for date_str, tasks in daily_stats.items():
        # 排序并取前两名
        sorted_tasks = sorted(tasks.items(), key=lambda x: x[1], reverse=True)[:2]
        display_data[date_str] = sorted_tasks # [('Name', minutes), ...]

    return render_template('month_view.html', year=year, month=month, data=display_data)

@app.route('/day/<date_str>')
def day_view(date_str):
    """日视图：4行6列"""
    events = load_events()
    day_events = []
    
    # 筛选当天的事件
    for e in events:
        if e['start'].startswith(date_str):
            day_events.append(e)
            
    return render_template('day_view.html', date=date_str, events=day_events)

# --- API 接口 (CRUD) ---

@app.route('/api/add', methods=['POST'])
def add_event():
    data = request.json
    events = load_events()
    new_event = {
        "id": str(uuid.uuid4()),
        "name": data['name'],
        "start": data['start'], # ISO Format
        "end": data['end']
    }
    events.append(new_event)
    save_events(events)
    return jsonify({"status": "success"})

@app.route('/api/delete', methods=['POST'])
def delete_event():
    event_id = request.json.get('id')
    events = load_events()
    events = [e for e in events if e['id'] != event_id]
    save_events(events)
    return jsonify({"status": "success"})

@app.route('/api/update', methods=['POST'])
def update_event():
    data = request.json
    events = load_events()
    for e in events:
        if e['id'] == data['id']:
            e['name'] = data['name']
            e['start'] = data['start']
            e['end'] = data['end']
            break
    save_events(events)
    return jsonify({"status": "success"})

if __name__ == '__main__':
    app.run(debug=True, port=5000)