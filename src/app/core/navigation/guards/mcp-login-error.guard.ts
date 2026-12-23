import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import {
  MCP_LOGIN_ERROR_MESSAGES,
  MCP_LOGIN_ERROR_PARAM,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';

// The backend sends the browser to /login?mcp=<code> when an assistant's ProConnect
// identity has no usable IPPER account: show the message, then drop the param.
export const mcpLoginErrorGuard: CanActivateFn = (route) => {
  const code = route.queryParamMap.get(MCP_LOGIN_ERROR_PARAM);
  const message = code ? MCP_LOGIN_ERROR_MESSAGES[code] : undefined;
  if (!message) {
    return true;
  }

  inject(AuthenticationStore).setLoginError({ status: 403, message });
  return inject(Router).createUrlTree(['/login']);
};
