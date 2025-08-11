// @ts-check
/**
 * @typedef {import("../generated/api").RunInput} RunInput
 * @typedef {import("../generated/api").FunctionRunResult} FunctionRunResult
 * @typedef {import("../generated/api").Operation} Operation
 */
/**
 * @type {FunctionRunResult}
 */
const NO_CHANGES = {
  operations: [],
};
/**
 * @param {RunInput} input
 * @returns {FunctionRunResult}
 */
export function run(input: any) {
  /**
   * @type {{
   *   stateProvinceCode: string
   *   message: number
   * }}
   */ return {
    operations: [
      {
        rename: {
          deliveryOptionHandle:
            input.cart.deliveryGroups[0].deliveryOptions[0].handle,
          title: "customized delivery",
        },
      },
    ],
  };
}
