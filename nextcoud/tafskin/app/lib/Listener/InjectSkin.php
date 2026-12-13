<?php

declare(strict_types=1);

namespace OCA\TafSkin\Listener;

use OCA\TafSkin\AppInfo\Application;
use OCA\TafSkin\Skins;
use OCP\AppFramework\Http\Events\BeforeLoginTemplateRenderedEvent;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\IAppConfig;
use OCP\IConfig;
use OCP\IRequest;
use OCP\IUserSession;
use OCP\Util;

/**
 * Adds the chosen skin's stylesheet and the appearance menu to every page
 * that renders a template: apps, settings, login and public shares.
 *
 * @template-implements IEventListener<BeforeTemplateRenderedEvent|BeforeLoginTemplateRenderedEvent>
 */
class InjectSkin implements IEventListener {
	private static bool $done = false;

	public function __construct(
		private IUserSession $userSession,
		private IConfig $config,
		private IAppConfig $appConfig,
		private IRequest $request,
	) {
	}

	public function handle(Event $event): void {
		if (!($event instanceof BeforeTemplateRenderedEvent || $event instanceof BeforeLoginTemplateRenderedEvent) || self::$done) {
			return;
		}
		self::$done = true;

		$skin = $this->pickSkin();
		Util::addStyle(Application::APP_ID, 'skins/' . $skin);
		Util::addScript(Application::APP_ID, 'main');
		Util::addHeader('meta', ['name' => 'tafskin-skin', 'content' => $skin]);

		$background = $this->wantsBackground();
		if ($background && $skin !== 'nextcloud') {
			Util::addStyle(Application::APP_ID, 'background');
		}
		Util::addHeader('meta', ['name' => 'tafskin-background', 'content' => $background ? '1' : '0']);
	}

	/** Off unless the account turned it on in the appearance menu. */
	private function wantsBackground(): bool {
		$user = $this->userSession->getUser();
		return $user !== null
			&& $this->config->getUserValue($user->getUID(), Application::APP_ID, 'background', '0') === '1';
	}

	/** Account setting, then the cookie (guests, first visit), then the admin default. */
	private function pickSkin(): string {
		$user = $this->userSession->getUser();
		if ($user !== null) {
			$saved = $this->config->getUserValue($user->getUID(), Application::APP_ID, 'skin', '');
			if (Skins::valid($saved)) {
				return $saved;
			}
		}
		$cookie = $this->request->getCookie('tafskin');
		if (is_string($cookie) && Skins::valid($cookie)) {
			return $cookie;
		}
		$default = $this->appConfig->getValueString(Application::APP_ID, 'default_skin', Skins::DEFAULT);
		return Skins::valid($default) ? $default : Skins::DEFAULT;
	}
}
