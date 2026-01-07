let currentQuery = '';       // query keeps track of what the user searched for
let nextPageToken = null;    // nextpagetoken keeps track of the token for the next page for loading more results
let autoLoadCount = 0;       // how many filtered empty pages we've auto‑retried
const MAX_AUTO_LOAD = 2;     // after 2 empty pages, switch to “Search Further”

// This waits for the entire page (HTML) to finish loading before running any JavaScript
document.addEventListener('DOMContentLoaded', function () {

  // Get references to important HTML elements
  const input = document.getElementById('search-box'); // This is the text box you type into
  const resultsContainer = document.getElementById('results'); // This is where we'll show the links

  // The single function that fetches & handles one “page” of results
  async function loadPage(query, pageToken, isInitialSearch = false) {
    // on a brand‑new search, reset all counters + UI
    if (isInitialSearch) {
      autoLoadCount = 0;    
      resultsContainer.innerHTML = '';
    }

    // build the URL
    let url = '/search?q=' + encodeURIComponent(query);
    if (pageToken) {
      url += '&pageToken=' + encodeURIComponent(pageToken);
    }

    try {
      const response = await fetch(url); // encodeURIComponent turns "dollar in my pocket" into dollar%20in%20my%20pocket
      const data = await response.json(); // Convert the response to JSON (so we can work with it like a JavaScript object)

      console.log("Received results:", data.results); // Show the list of results in the browser console

      nextPageToken = data.nextPageToken || null; // Save the nextPageToken for later

      // If there were no results returned on this page...
      if (data.results.length === 0) {
        // 1) auto‑retry up to MAX_AUTO_LOAD pages
        if (nextPageToken && autoLoadCount < MAX_AUTO_LOAD) {
          console.log("AUTO LOAD COUNT IS", autoLoadCount);
          autoLoadCount++;
          console.log("AUTO LOAD COUNT IS", autoLoadCount);
          // recurse to load the next page automatically
          return await loadPage(query, nextPageToken, false);
        }

        // 2) no new results but we already have some — show message at end
        const message = document.createElement('p');
        message.textContent = "No results found on this page.";
        message.classList.add('no-results-message');
        resultsContainer.appendChild(message);
        if (nextPageToken) {
          addLoadMoreButton(true);   // pass `true` → “Search Further”
        }
        return;
      }

      // We have some results: display them
      displayResults(data.results);
      // And put either “Load More” or “Search Further” under them
      addLoadMoreButton(false);

    } catch (error) {
      console.error("Error during fetch:", error); // If something goes wrong (like the server didn't respond), show an error
      resultsContainer.textContent = "An error occurred while searching.";
    }
  }

  // This function will run whenever you press a key while the input box is focused
  async function handleKeyPress(event) {
    // Only run the code if the key that was pressed is "Enter"
    if (event.key === 'Enter') {
      const query = input.value.trim(); // Remove any extra spaces before or after the input

      // If the input box is empty, don't do anything
      if (query === '') {
        return;
      }

      currentQuery = query; // Save the current query for future page loads
      // Kick off a fresh search (isInitialSearch = true)
      await loadPage(query, null, true);
    }
  }

  // This function handles what happens when the Load More / Search Further button is clicked
  async function Fire_LoadMore(e) {
    if (!currentQuery || !nextPageToken) return;
    // continue loading where we left off
    await loadPage(currentQuery, nextPageToken, false);
  }

  // This function displays the search results on the screen
  function displayResults(results) {
    for (let i = 0; i < results.length; i++) {
      const video = results[i]; // Current video info

      // Create the outer container
      const resultDiv = document.createElement('div');
      resultDiv.classList.add('video-result');

      // Create the thumbnail image
      const thumbnail = document.createElement('img');
      thumbnail.src = video.thumbnail;
      thumbnail.alt = "Thumbnail";
      thumbnail.classList.add('video-thumbnail');

      // Create the container for text info
      const infoDiv = document.createElement('div');
      infoDiv.classList.add('video-info');

      // Title link
      const title = document.createElement('a');
      title.href = video.link;
      title.textContent = video.title;
      title.target = '_blank'; // opens in new tab
      title.classList.add('video-title');

      // Channel name
      const channel = document.createElement('p');
      channel.textContent = video.channel;
      channel.classList.add('video-channel');

      // Length (optional, can be blank)
      const length = document.createElement('p');
      length.textContent = video.length || "";
      length.classList.add('video-length');

      // Add title, channel, and length to the info container
      infoDiv.appendChild(title);
      infoDiv.appendChild(channel);
      infoDiv.appendChild(length);

      // Add the thumbnail and info to the outer container
      resultDiv.appendChild(thumbnail);
      resultDiv.appendChild(infoDiv);

      // Add this entire video result to the results container
      resultsContainer.appendChild(resultDiv);
    }
  }

  // Adds the "Load More" button to the bottom
  // `searchFurther`: if true, label is “Search Further” instead of “Load More”
  function addLoadMoreButton(searchFurther = false) {

    // Remove existing button if it exists
    const existingButton = document.getElementById('loadMore');
    if (existingButton) {
      existingButton.remove();
    }

    const button = document.createElement("div");
    button.id = 'loadMore';
    if (searchFurther) {
      button.textContent = 'Search Further';
    } else {
      button.textContent = 'Load More';
    }
    button.style.cursor = 'pointer';
    button.classList.add('loadMore');

    // Listen for clicks on the Load More / Search Further button
    button.addEventListener('click', Fire_LoadMore);

    // Add it to the bottom of the results
    resultsContainer.appendChild(button);
  }

  // Start listening for keypresses on the input box
  input.addEventListener('keypress', handleKeyPress);

});