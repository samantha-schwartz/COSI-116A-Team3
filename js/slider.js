// year slider with a play button: drag to pick a year, or press play to watch 2017 to 2024
function yearButtons() {

    function chart(selector) {

        const firstYear = 2017;
        const lastYear = 2024;
        const holder = d3.select(selector);
        const playButton = holder.select("#play-button");
        const slider = holder.select("#year-slider");
        const yearLabel = holder.select("#year-label");
        let timer = null;

        // show a year everywhere (slider, label, charts)
        function showYear(year) {
            slider.property("value", year);
            yearLabel.text(year);
            if (window.selectYear) {
                window.selectYear(year);
            }
        }

        function stop() {
            clearInterval(timer);
            timer = null;
            playButton.text("▶ Play");
        }

        // dragging the slider stops the animation and jumps to that year
        slider.on("input", function () {
            stop();
            showYear(+this.value);
        });

        // play goes one year forward every second, starting over if we're at the end
        playButton.on("click", function () {
            if (timer) {
                stop();
                return;
            }
            let year = +slider.property("value");
            if (year >= lastYear) {
                year = firstYear;
                showYear(year);
            }
            playButton.text("❚❚ Pause");
            timer = setInterval(function () {
                year += 1;
                showYear(year);
                if (year >= lastYear) stop();
            }, 1000);
        });

        showYear(+slider.property("value"));
        return chart;
    }

    return chart;
}

// slider for selecting neighborhoods based on different categories
function neighborhoodSlider() {

    function chart(controlsSelector, data) {

        // define the available categories and their data fields
        const metrics = {
            families: {
                label: "Homes with families",
                format: d => d + "%",
                color: "#F28E2B"
            },

            students: {
                label: "Off-campus students",
                field: "students",
                format: d => d3.format(",")(d),
                color: "#4E79A7"
            },
            rent: {
                label: "Average rent",
                format: d => "$" + d3.format(",")(d),
                color: "#57a24d"
            }
        };

        // set the default category and neighborhood
        let selectedMetric = "families";
        let selectedIndex = 0;

        // select the container and clear existing content
        const controls = d3.select(controlsSelector);
        controls.selectAll("*").remove();

        // Create category dropdown separately
        const categoryControls = d3.select("#category-control");
        categoryControls.selectAll("*").remove();

        categoryControls.append("label")
            .text("Choose a category: ");

        const dropdown = categoryControls.append("select")
            .style("margin-left", "8px")
            .style("padding", "6px");

        // add the category options to the dropdown
        dropdown.selectAll("option")
            .data(Object.entries(metrics))
            .join("option")
            .attr("value", d => d[0])
            .text(d => d[1].label);

        // create a container for the neighborhood name and value
        const display = controls.append("div")
            .style("margin-top", "25px")
            .style("text-align", "center");

        // display the selected neighborhood name
        const neighborhoodName = display.append("div")
            .style("font-size", "24px")
            .style("font-weight", "bold");

        // display the selected neighborhood's value
        const neighborhoodValue = display.append("div")
            .style("font-size", "16px")
            .style("margin-top", "5px")
            .style("color", "#666");

        // create the neighborhood slider
        const slider = controls.append("input")
            .attr("type", "range")
            .attr("min", 0)
            .attr("max", data.length - 1)
            .attr("step", 1)
            .attr("value", 0)
            .style("width", "100%")
            .style("margin-top", "20px")
            .style("cursor", "pointer");

        // create labels for the lowest and highest neighborhoods
        const rangeLabels = controls.append("div")
            .style("display", "flex")
            .style("justify-content", "space-between")
            .style("font-size", "12px")
            .style("color", "#777");

        const lowestLabel = rangeLabels.append("span");
        const highestLabel = rangeLabels.append("span");

        // store the neighborhoods in sorted order
        let sortedData = [];
        let selectedZip = null;

        // update the selected neighborhood and its information
        function update() {

            // get the selected category
            const metric = metrics[selectedMetric];
            const field = selectedMetric === "families"
                ? "kids" + (window.selectedYear || 2024)
                : selectedMetric === "rent"
                    ? "zillowRent" + (window.selectedYear || 2024)
                    : "students" + (window.selectedYear || 2024);

            // sort neighborhoods from lowest to highest value
            sortedData = data
                .filter(d =>
                    d[field] !== null &&
                    Number.isFinite(d[field])
                )
                .sort((a, b) =>
                    a[field] - b[field]
                );

            // keep the selected position within the slider range
            selectedIndex = Math.min(
                selectedIndex,
                sortedData.length - 1
            );

            const selectedZipIndex = sortedData.findIndex(d => d.zip === selectedZip);
            if (selectedZipIndex !== -1) {
                selectedIndex = selectedZipIndex;
            }

            // update the slider to match the number of neighborhoods
            slider
                .attr("max", sortedData.length - 1)
                .property("value", selectedIndex);

            // get the currently selected neighborhood
            const selected = sortedData[selectedIndex];
            selectedZip = selected.zip;

            // display the neighborhood name
            neighborhoodName
                .text(selected.name);

            // display the neighborhood's value
            neighborhoodValue
                .text(metric.format(selected[field]));

            // change the slider color based on the selected category
            slider.style("accent-color", metric.color);

            // display the lowest and highest neighborhoods
            lowestLabel.text(
                "Lowest: " + sortedData[0].name
            );

            highestLabel.text(
                "Highest: " +
                sortedData[sortedData.length - 1].name
            );
        }

        // update the chart when a different category is selected
        dropdown.on("change", function () {

            selectedMetric = this.value;
            window.selectedCategory = selectedMetric;
            if (window.updateHeatmapCategory) {
                window.updateHeatmapCategory(selectedMetric);
            }

            update();
        });

        // update the neighborhood when the slider moves
        slider.on("input", function () {

            selectedIndex = +this.value;
            selectedZip = sortedData[selectedIndex].zip;

            update();
            if (window.selectZipFromSlider) {
                window.selectZipFromSlider(selectedZip);
            }
        });

        chart.selectZip = function (zip) {
            const index = sortedData.findIndex(d => d.zip === zip);
            if (index !== -1) {
                selectedIndex = index;
                selectedZip = zip;
                update();
            }
            return chart;
        };

        chart.getSelectedZip = function () {
            return selectedZip;
        };

        chart.updateYear = function () {
            update();
            return chart;
        };

        // display the initial neighborhood
        update();

        return chart;
    }

    return chart;
}