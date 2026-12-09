"use server";

import { db } from "@/lib/db";
import { api, convexMutation, convexQuery, isConvexEnabled } from "@/lib/convex";
import { ensureSellerSubscription } from "@/lib/subscription-guard";
import { OrderStatus, ProductStatus } from "@/lib/types";
import { currentUser } from "@clerk/nextjs/server";
import { isGuestAuthorizedForOrder } from "@/lib/guest-checkout";

// Function: getOrder
// Description: Retrieves a specific order by its ID for the authenticated user or an authorized guest session,
//              including associated groups, items, store information, item count, and shipping address.
// Parameters:
//   - params: orderId.
// Returns: Object containing order details with groups sorted by totalPrice in descending order.
export const getOrder = async (orderId: string) => {
  // Retrieve current user
  const user = await currentUser();
  const isGuestAuthorized = !user ? await isGuestAuthorizedForOrder(orderId) : false;

  // Check if user is authenticated or has a signed guest order token
  if (!user && !isGuestAuthorized) throw new Error("Unauthenticated.");

  if (isConvexEnabled()) {
    return await convexQuery(api.orders.getOrder, {
      orderId,
      userId: user?.id || "",
    });
  }

  // Get order details, with groups, product items, and ordered by total price
  const order = await db.order.findUnique({
    where: user
      ? {
          id: orderId,
          userId: user.id,
        }
      : {
          id: orderId,
        },
    include: {
      groups: {
        include: {
          items: true,
          store: true,
          coupon: true,
          _count: {
            select: {
              items: true,
            },
          },
        },
        orderBy: {
          total: "desc",
        },
      },
      shippingAddress: {
        include: {
          country: true,
          user: true,
        },
      },
      paymentDetails: true,
    },
  });

  return order;
};

/**
 * @name updateOrderGroupStatus
 * @description - Updates the status of a specified order group.
 *              - Throws an error if the user is not authenticated or lacks seller privileges.
 * @access User
 * @param storeId - The store id of the seller to verify ownership.
 * @param groupId - The ID of the order group whose status is to be updated.
 * @param status - The new status to be set for the order.
 * @returns {Object} - Updated order status.
 */

export const updateOrderGroupStatus = async (
  storeId: string,
  groupId: string,
  status: OrderStatus
) => {
  // Retrieve current user
  const user = await currentUser();

  // Check if user is authenticated
  if (!user) throw new Error("Unauthenticated.");

  await ensureSellerSubscription(user.id);

  if (isConvexEnabled()) {
    return await convexMutation(api.orders.updateOrderGroupStatus, {
      storeId,
      groupId,
      status,
      userId: user.id,
    });
  }

  const store = await db.store.findUnique({
    where: {
      id: storeId,
      userId: user.id,
    },
  });

  // Verify seller ownership
  if (!store) {
    throw new Error("Unauthorized Access !");
  }

  // Retrieve the order to be updated
  const order = await db.orderGroup.findUnique({
    where: {
      id: groupId,
      storeId: storeId,
    },
  });

  // Ensure order existence
  if (!order) throw new Error("Order not found.");

  // Update the order status
  const updatedOrder = await db.orderGroup.update({
    where: {
      id: groupId,
    },
    data: {
      status,
    },
  });

  return updatedOrder.status;
};

export const updateOrderItemStatus = async (
  storeId: string,
  orderItemId: string,
  status: ProductStatus
) => {
  // Retrieve current user
  const user = await currentUser();

  // Check if user is authenticated
  if (!user) throw new Error("Unauthenticated.");

  await ensureSellerSubscription(user.id);

  if (isConvexEnabled()) {
    return await convexMutation(api.orders.updateOrderItemStatus, {
      storeId,
      orderItemId,
      status,
      userId: user.id,
    });
  }

  const store = await db.store.findUnique({
    where: {
      id: storeId,
      userId: user.id,
    },
  });

  // Verify seller ownership
  if (!store) {
    throw new Error("Unauthorized Access !");
  }

  // Retrieve the product item to be updated
  const product = await db.orderItem.findUnique({
    where: {
      id: orderItemId,
    },
  });

  // Ensure order existence
  if (!product) throw new Error("Order item not found.");

  // Update the order status
  const updatedProduct = await db.orderItem.update({
    where: {
      id: orderItemId,
    },
    data: {
      status,
    },
  });

  return updatedProduct.status;
};
