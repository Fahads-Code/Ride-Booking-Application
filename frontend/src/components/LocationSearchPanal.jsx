const LocationSearchPanal = (props) => {
  const limitSuggestions = (suggestions, count = 5) => {
    if (!Array.isArray(suggestions)) return [];
    return suggestions.slice(0, count);
  };

  const shortenLabel = (description) => {
    if (!description) return "";
    const parts = description.split(",").map((part) => part.trim()).filter(Boolean);
    const trimmed = parts.slice(0, 2).join(", ");
    return trimmed.length > 60 ? `${trimmed.slice(0, 57)}...` : trimmed;
  };

  const inputSuggestion = props.searchText ? props.searchText.trim() : "";
  const suggestions = limitSuggestions(props.suggestions, 5);
  const displaySuggestions = suggestions.length > 0
    ? suggestions
    : inputSuggestion
      ? [{ description: inputSuggestion, place_id: "typed-input" }]
      : [];

  return (
    <div className="[@media(max-height:670px)]:mt-5">
      {props.loading && (
        <div className="text-center text-sm text-gray-500 py-4">Loading suggestions...</div>
      )}
      {!props.loading && props.suggestionError && (
        <div className="text-center text-sm text-red-500 py-4">{props.suggestionError}</div>
      )}
      {!props.loading && !props.suggestionError && displaySuggestions.length === 0 && (
        <div className="text-center text-sm text-gray-500 py-4">Type at least 3 characters to see suggestions.</div>
      )}
      {!props.loading && !props.suggestionError && displaySuggestions.map((item, index) => {
        return (
          <div
            key={item.place_id ?? index}
            onClick={() => {
              props.onSelectSuggestion(item.description, item);
            }}
            className="flex border-2 border-gray-100 p-3 my-2 rounded-xl active:border-black justify-start items-center gap-4 cursor-pointer"
          >
            <h2 className="bg-[#eee] h-10 flex justify-center items-center w-12 p-1 rounded-full">
              <i className="ri-map-pin-fill"></i>
            </h2>
            <h4>{shortenLabel(item.description)}</h4>
          </div>
        );
      })}
    </div>
  );
};

export default LocationSearchPanal;
