<?php

declare(strict_types=1);

namespace OCA\TafSkin\Controller;

use OCA\TafSkin\AppInfo\Application;
use OCA\TafSkin\Skins;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IConfig;
use OCP\IRequest;
use OCP\IUserSession;

class SkinController extends Controller {
	public function __construct(
		IRequest $request,
		private IUserSession $userSession,
		private IConfig $config,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	#[NoAdminRequired]
	public function set(string $skin = ''): JSONResponse {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return new JSONResponse(['error' => 'not signed in'], Http::STATUS_UNAUTHORIZED);
		}
		if (!Skins::valid($skin)) {
			return new JSONResponse(['error' => 'unknown skin'], Http::STATUS_BAD_REQUEST);
		}
		$this->config->setUserValue($user->getUID(), Application::APP_ID, 'skin', $skin);
		return new JSONResponse(['skin' => $skin]);
	}

	/** Show Nextcloud's background image (Personal settings → Appearance) behind the skin. */
	#[NoAdminRequired]
	public function setBackground(bool $on = false): JSONResponse {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return new JSONResponse(['error' => 'not signed in'], Http::STATUS_UNAUTHORIZED);
		}
		$this->config->setUserValue($user->getUID(), Application::APP_ID, 'background', $on ? '1' : '0');
		return new JSONResponse(['background' => $on]);
	}
}
