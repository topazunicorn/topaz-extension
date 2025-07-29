/**
 * Handles the direct manipulation of DOM elements, such as hiding or blurring them.
 */
class ElementEffects {
    hideElements(elements) {
        elements.forEach(el => {
            // A simple hide. A real implementation might use more advanced techniques.
            el.style.display = 'none';
        });
    }
    async restoreAllElements() {
        const hiddenElements = document.querySelectorAll('[data-topaz-id]');
        hiddenElements.forEach(el => {
            el.style.display = '';
        });
    }
}
export default ElementEffects;
