from flask import Flask, jsonify, render_template, request, send_from_directory
import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
import time
import os

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache for parsed releases
# Structure: { "timestamp": float, "data": list }
cache = {
    "timestamp": 0.0,
    "data": []
}
CACHE_DURATION_SEC = 3600  # 1 hour cache by default

def parse_release_notes():
    """Fetches and parses the XML feed, splitting entries into individual release items."""
    req = urllib.request.Request(
        FEED_URL, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'}
    )
    with urllib.request.urlopen(req, timeout=15) as response:
        xml_data = response.read()
        
    root = ET.fromstring(xml_data)
    
    # Atom namespace
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    releases = []
    
    for entry in root.findall('atom:entry', ns):
        date_str = entry.find('atom:title', ns).text
        updated_str = entry.find('atom:updated', ns).text
        
        link_elem = entry.find("atom:link[@rel='alternate']", ns)
        link_url = link_elem.get('href') if link_elem is not None else ""
        
        content_elem = entry.find('atom:content', ns)
        if content_elem is None:
            continue
            
        html_content = content_elem.text
        if not html_content:
            continue
            
        soup = BeautifulSoup(html_content, 'html.parser')
        headers = soup.find_all('h3')
        
        # If there are no h3 tags, treat the whole content as one item
        if not headers:
            desc_html = str(soup)
            desc_text = soup.get_text(separator=' ').strip()
            releases.append({
                "id": f"{date_str.replace(' ', '_')}_0",
                "date": date_str,
                "updated": updated_str,
                "type": "Update",
                "description": desc_html,
                "text_description": " ".join(desc_text.split()),
                "link": link_url
            })
            continue
            
        for i, h3 in enumerate(headers):
            update_type = h3.get_text().strip()
            
            # Sibling elements until the next h3
            siblings = []
            next_node = h3.next_sibling
            while next_node and next_node.name != 'h3':
                if next_node.name:
                    siblings.append(next_node)
                next_node = next_node.next_sibling
            
            # Reconstruct HTML and text
            item_soup = BeautifulSoup("", "html.parser")
            for s in siblings:
                item_soup.append(s)
            
            desc_html = str(item_soup).strip()
            desc_text = item_soup.get_text(separator=' ').strip()
            desc_text = " ".join(desc_text.split())
            
            releases.append({
                "id": f"{date_str.replace(' ', '_')}_{i}".replace(',', ''),
                "date": date_str,
                "updated": updated_str,
                "type": update_type,
                "description": desc_html,
                "text_description": desc_text,
                "link": f"{link_url}#{date_str.replace(' ', '_')}"
            })
            
    return releases

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    current_time = time.time()
    
    # Check if cache is valid and not forcing a refresh
    if not force_refresh and cache['data'] and (current_time - cache['timestamp'] < CACHE_DURATION_SEC):
        return jsonify({
            "source": "cache",
            "timestamp": cache['timestamp'],
            "releases": cache['data']
        })
        
    try:
        # Fetch fresh data
        fresh_data = parse_release_notes()
        
        # Update cache
        cache['data'] = fresh_data
        cache['timestamp'] = current_time
        
        return jsonify({
            "source": "network",
            "timestamp": cache['timestamp'],
            "releases": fresh_data
        })
    except Exception as e:
        # If network fetch fails, fall back to cache if available
        if cache['data']:
            return jsonify({
                "source": "fallback_cache",
                "timestamp": cache['timestamp'],
                "releases": cache['data'],
                "error": str(e)
            }), 200
        else:
            return jsonify({
                "error": f"Failed to fetch release notes: {str(e)}"
            }), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
