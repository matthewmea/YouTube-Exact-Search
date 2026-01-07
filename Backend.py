from flask import Flask, request, jsonify, send_from_directory
import requests
import os

app = Flask(__name__, static_folder='static', static_url_path='/static')

@app.route('/')
def home():
    # Serve the index.html from the 'static' folder
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    # Serve other static files like CSS, JS, images if needed explicitly
    return send_from_directory(app.static_folder, path)

#works !!!
def get_key():
    # read the key file from the static folder
    key_path = os.path.join(app.static_folder, "KEY.txt")
    with open(key_path, "r") as key:
        return key.read().strip()  # .strip() just to avoid newline errors

#get the key
YOUTUBE_API_KEY = get_key()

#setting up youtube API
def youtube_search(query, page_token=None):
    url = "https://www.googleapis.com/youtube/v3/search" 
    #all of these things require an endpoint (can be found on the API page apparently but i haven't seen it lol)
    params = {
        "key": YOUTUBE_API_KEY,
        "q": f'"{query}"',
        "part": "snippet",
        "maxResults": 50,
        "type": "video"
    }

    if page_token:
        params["pageToken"] = page_token


    response = requests.get(url, params=params) 
    #i need requests to call this and also params=params is just the expected parameter with a default value set to params. they're separate but are different.
    data = response.json()
    return data

#this function goes through the API result and finds videos with an EXACT title match
def get_wanted_material(youtubesearchwithparameter, exact_title):
    results = []

    for obj in youtubesearchwithparameter.get("items", []):
        title = obj["snippet"]["title"]

        # Match title exactly (case-insensitive)
        if title.strip().lower() == exact_title.strip().lower():
            video_id = obj["id"]["videoId"]
            video_link = f"https://www.youtube.com/watch?v={video_id}"
            thumbnail_url = obj["snippet"]["thumbnails"]["high"]["url"]  # or "medium" or "default"
            channel_name = obj["snippet"]["channelTitle"]

            # Append as a structured dictionary
            results.append({
                "title": title,
                "channel": channel_name,
                "thumbnail": thumbnail_url,
                "link": video_link
            })

    return results


@app.route("/search")
def search():
    query = request.args.get("q", "")  
    # this pulls from the link like http://localhost:5000/search?q=dollar+in+my+pocket 
    #(query becomes dollar in my pocket)
    page_token = request.args.get("pageToken")  
    # optionally gets the pageToken from the link if requesting the next page of results

    if not query:
        return jsonify({"results": [], "nextPageToken": None})  
        # if there's no search just return an empty list and no next page

    # call the YouTube API using the query and optional page token (remember you set page_token=None by default)
    search_result = youtube_search(query, page_token)

    # get only the videos that match the exact title
    results = get_wanted_material(search_result, query)

    # try to get the token for the next page (if more results exist)
    next_token = search_result.get("nextPageToken", None)

    # send the list of result dictionaries (link, title, thumbnail, etc.)
    # and also send the next page token if it exists
    return jsonify({
        "results": results,
        "nextPageToken": next_token
    })

#start the flask app only if you're running this file directly
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)